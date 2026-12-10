import { describe, expect, it } from 'vitest';
import { numberGuard, disclosureGuard, isExactQuote, capWords } from '../guards';
import { buildRMFacts, releaseReasons } from '../facts';
import { interviewFallback, feedbackFallback, memoFallback, chatterFallback } from '../fallbacks';
import { handleAI } from '../../../api/_handler';
import { createInitialState, simulateQuarter, REFERENCE_PLANS, DEFAULT_SEED } from '../../engine';

describe('guards', () => {
  it('number guard allows facts within 1% and small integers, rejects invented numbers', () => {
    expect(numberGuard('I sold ₹16.5L in 3 weeks', [16.5])).toEqual([]);
    expect(numberGuard('About 16.6 lakh', [16.5])).toEqual([]);
    expect(numberGuard('I opened 47 accounts', [46])).toEqual([47]);
  });
  it('disclosure guard flags codes that were not released', () => {
    expect(disclosureGuard(['PUSH_PAYS', 'ACCOUNTS_CHEAP'], ['PUSH_PAYS'])).toEqual(['ACCOUNTS_CHEAP']);
  });
  it('quotes must be exact substrings; word caps hold', () => {
    expect(isExactQuote('the cap', 'I hit the cap early.')).toBe(true);
    expect(isExactQuote('the ceiling', 'I hit the cap early.')).toBe(false);
    expect(capWords('one two three', 3)).toBe(true);
    expect(capWords('one two three four', 3)).toBe(false);
  });
});

describe('disclosure gate and fallbacks', () => {
  const g0 = createInitialState(DEFAULT_SEED);
  const { result, next } = simulateQuarter(g0, REFERENCE_PLANS.statusQuo);
  const ghostRm = result.rms.find((r) => r.reasons.includes('ACCOUNTS_CHEAP'))!;
  it('a hidden reason is never released without evidence', () => {
    const f = buildRMFacts(next, result, ghostRm.rmId)!;
    expect(releaseReasons(f, ['accounts'], false, null)).not.toContain('ACCOUNTS_CHEAP');
    const fb = interviewFallback(f, releaseReasons(f, ['accounts'], false, null), ['accounts'], null);
    expect(fb.disclosed).not.toContain('ACCOUNTS_CHEAP');
  });
  it('scripted text passes the number guard', () => {
    for (const rm of result.rms) {
      const f = buildRMFacts(next, result, rm.rmId)!;
      expect(numberGuard(chatterFallback(f, 1), f.allowed_numbers)).toEqual([]);
      for (const t of ['pay', 'accounts', 'customers', 'service', 'timing', 'team']) {
        const fb = interviewFallback(f, releaseReasons(f, [t], false, null), [t], null);
        expect(numberGuard(fb.reply, f.allowed_numbers)).toEqual([]);
      }
    }
  });
  it('memo fallback renders after Q3; checklist quotes come from the reflection', () => {
    let g = g0;
    for (let i = 0; i < 3; i++) g = simulateQuarter(g, REFERENCE_PLANS.statusQuo).next;
    expect(memoFallback(g.results[2])).toMatch(/penalty/);
    const refl = 'The accounts weight paid for ghost accounts because nothing checked them. In Q1 Vikram opened 46. I would add a clawback, but at the cost of morale.';
    for (const c of feedbackFallback(refl).criteria) if (c.quote) expect(refl.includes(c.quote)).toBe(true);
  });
});

describe('server handler', () => {
  it('reports unavailable without a key and never calls out', async () => {
    expect((await handleAI('GET', '', 'k', {})).body).toEqual({ available: false });
    const r = await handleAI('POST', JSON.stringify({ task: 'chatter', payload: {} }), 'k', {});
    expect(r.status).toBe(200);
    expect(r.body.available).toBe(false);
  });
  it('rejects unknown tasks, bad JSON, oversized bodies and other methods', async () => {
    const env = { ANTHROPIC_API_KEY: 'sk-ant-test-xxxxxxxxxxxx' };
    expect((await handleAI('POST', JSON.stringify({ task: 'shell', payload: {} }), 'a', env)).status).toBe(400);
    expect((await handleAI('POST', '{nope', 'a', env)).status).toBe(400);
    expect((await handleAI('POST', 'x'.repeat(9000), 'a', env)).status).toBe(413);
    expect((await handleAI('PUT', '', 'a', env)).status).toBe(405);
  });
});

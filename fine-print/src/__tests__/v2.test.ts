import { describe, expect, it } from 'vitest';
import { CHAPTERS, REFERENCE_PLANS, dailyScenario, playScenario, progressEvents, istDate } from '../engine';
import { decodeShare, encodeShare, dailyGrid, shareText } from '../game/share';
import { nextStreak, DEFAULT_PROFILE, useProfile } from '../progress/profile';
import { mergeProfiles } from '../lib/backend';
import { codexFromEvents, CODEX } from '../progress/codex';
import { ACHIEVEMENTS } from '../progress/achievements';
import { levelFromXp, xpForLevel, titleFor } from '../progress/levels';
import { chapterUnlocked } from '../progress/gates';
import { searchHelp, recapFallback } from '../ai/client';
import { HELP } from '../content/help';
import { handleVerify, scoreDaily } from '../../api/_verify';
import { ogSvg } from '../../api/og';
import { planSentence } from '../game/describe';

const SQ = REFERENCE_PLANS.statusQuo;
const fast = { counterfactuals: false } as const;

describe('share links', () => {
  it('round-trip and sanitise', () => {
    const id = encodeShare({ k: 'daily', id: '2026-12-10', p: SQ, v: -3.2, s: 1, n: 'Asha <script>' });
    const p = decodeShare(id)!;
    expect(p.k).toBe('daily');
    expect(p.v).toBe(-3.2);
    expect(p.p.variableShare).toBe(0.5);
    expect(decodeShare('not-base64!!')).toBeNull();
  });
  it('emoji grid has one square per RM and share text has stars', () => {
    const r = playScenario(CHAPTERS[0].scenario, SQ, fast).result;
    const g = dailyGrid(r);
    expect([...g.split('\n')[0]].length).toBe(6);
    expect(shareText({ kind: 'daily', id: 'x', stars: 2, value: 1, grid: g, url: 'u' })).toContain('⭐⭐☆');
  });
});

describe('progression', () => {
  it('XP curve and titles follow the spec', () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(4)).toBe(800);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(titleFor(1)).toBe('Trainee');
    expect(titleFor(6)).toBe('Team Lead');
    expect(titleFor(40)).toBe('Incentive Architect');
  });
  it('streaks: consecutive days grow, freezes cover gaps, every 7 days earns one (max 2)', () => {
    let p = { streak: 0, lastActiveDay: null as string | null, freezes: 0, bestStreak: 0 };
    for (let d = 1; d <= 7; d++) { const n = nextStreak(p, `2026-12-0${d}`); p = { ...n, lastActiveDay: `2026-12-0${d}` }; }
    expect(p.streak).toBe(7);
    expect(p.freezes).toBe(1);
    const gap = nextStreak(p, '2026-12-09'); // missed the 8th
    expect(gap.usedFreeze).toBe(1);
    expect(gap.streak).toBe(8);
    expect(nextStreak({ ...p, freezes: 0 }, '2026-12-12').streak).toBe(1);
  });
  it('recordPlay awards XP, codex cards, achievements and caps Insight at 10', () => {
    useProfile.getState().reset();
    const r = playScenario(CHAPTERS[0].scenario, SQ, fast).result;
    const out = useProfile.getState().recordPlay({ events: progressEvents(r), stars: 3, chapter: 0, value: -1, deltaVsStart: 5, predictionsRight: 0, confessions: 0, whispers: 1, usedUndo: false, pro: false });
    expect(out.xp).toBeGreaterThan(100);
    expect(out.codex).toContain('ghost_accounts');
    expect(out.achievements).toContain('first_day');
    expect(out.achievements).toContain('whisper');
    expect(useProfile.getState().tutorialDone).toBe(true);
    for (let i = 0; i < 10; i++) useProfile.getState().recordPlay({ events: [], stars: 3, chapter: 2, value: 1, deltaVsStart: 1, predictionsRight: 0, confessions: 0, whispers: 0, usedUndo: false, pro: false });
    expect(useProfile.getState().insight).toBe(10);
  });
  it('gating: chapter 1 always open, 2 after the tutorial, 3 after a star in 2', () => {
    const base = { chapters: {}, tutorialDone: false, educator: false };
    expect(chapterUnlocked(1, base)).toBe(true);
    expect(chapterUnlocked(2, base)).toBe(false);
    expect(chapterUnlocked(2, { ...base, tutorialDone: true })).toBe(true);
    expect(chapterUnlocked(3, { ...base, chapters: { 2: { stars: 1, best: 0 } } })).toBe(true);
    expect(chapterUnlocked(4, { ...base, educator: true })).toBe(true);
  });
  it('18 Codex cards, about two dozen achievements, unique ids', () => {
    expect(CODEX.length).toBe(18);
    expect(new Set(CODEX.map((c) => c.id)).size).toBe(18);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(codexFromEvents([{ type: 'no_gaming' }])).toEqual(['clean_quarter']);
  });
  it('guest-to-account merge keeps the best of both', () => {
    const a = { ...DEFAULT_PROFILE, xp: 300, codex: ['goodhart'], chapters: { 0: { stars: 2, best: -1 } } };
    const m = mergeProfiles(a, { xp: 500, codex: ['ratchet'], chapters: { 0: { stars: 1, best: 3 } }, displayName: 'Asha' });
    expect(m.xp).toBe(500);
    expect(m.codex.sort()).toEqual(['goodhart', 'ratchet']);
    expect(m.chapters[0]).toEqual({ stars: 2, best: 3 });
    expect(m.displayName).toBe('Asha');
  });
});

describe('server verification', () => {
  const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc' };
  it('is disabled without configuration', async () => {
    expect((await handleVerify('POST', '{}', '', '1', {})).status).toBe(503);
  });
  it('rejects old dates and stores the engine’s value, not the client’s', async () => {
    const now = Date.parse('2026-12-10T06:00:00Z');
    const today = istDate(new Date(now));
    expect((await handleVerify('POST', JSON.stringify({ kind: 'daily', date: '2020-01-01', plan: SQ }), 'Bearer t', '2', env, now)).status).toBe(400);
    const sent: string[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1' }), { status: 200 });
      sent.push(String(init?.body));
      return new Response(null, { status: 201 });
    }) as typeof fetch;
    const out = await handleVerify('POST', JSON.stringify({ kind: 'daily', date: today, plan: SQ, value: 999 }), 'Bearer t', '3', env, now, f);
    expect(out.status).toBe(200);
    const expected = scoreDaily(today, SQ);
    expect(out.body.value).toBe(expected.value);
    expect(JSON.parse(sent[0]).value).toBe(expected.value);
  });
  it('the daily score matches what the browser computes', () => {
    const d = '2026-12-10';
    expect(scoreDaily(d, SQ).value).toBe(playScenario(dailyScenario(d).scenario, SQ, fast).value);
  });
});

describe('copy and help', () => {
  it('plan sentence is plain language', () => {
    expect(planSentence(SQ, CHAPTERS[1].scenario)).toBe('50% of pay is bonus. It pays 60% on sales, 40% on new accounts. It pays in a straight line. It stops at 200% of target.');
  });
  it('help search finds the right article offline', () => {
    expect(searchHelp('what are ghost accounts', HELP)[0].id).toBe('ghosts');
    expect(searchHelp('xyzzy', HELP)).toEqual([]);
  });
  it('recap fallback names the MVP and a mechanism', () => {
    const t = recapFallback({ total: 5, quarters: [1, 3, -2, 3], mvp: 'Meera', gamer: 'Vikram', gamerHow: 'empty accounts counted as wins', concepts: ['Goodhart’s law'] });
    expect(t).toContain('Meera');
    expect(t).toContain('Vikram');
    expect(t).toContain('Q2');
  });
  it('OG card escapes names', () => {
    expect(ogSvg({ title: 't', value: 1, stars: 2, name: '<b>&' })).toContain('&lt;b&gt;&amp;');
  });
});

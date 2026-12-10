import { describe, expect, it } from 'vitest';
import {
  CHAPTERS, DEFAULT_SCENARIO, DEFAULT_SEED, MODIFIERS, REFERENCE_PLANS, applyScenario, dailyScenario, fourOf, istDate,
  playScenario, progressEvents, runScenario, scenarioState, simulateRun, starThresholds, starsFor, whisper,
} from '../index.js';

const SQ = REFERENCE_PLANS.statusQuo;
const TI = REFERENCE_PLANS.theoryInformed;
const fast = { counterfactuals: false } as const;

describe('Scenario config', () => {
  it('the default scenario reproduces the original game exactly', () => {
    for (const p of [SQ, TI]) {
      expect(JSON.stringify(runScenario(DEFAULT_SCENARIO, fourOf(p), fast))).toBe(JSON.stringify(simulateRun(fourOf(p), DEFAULT_SEED, fast)));
    }
  });
  it('closed clauses keep the starting values and banned measures get no weight', () => {
    const ch0 = CHAPTERS[0].scenario;
    const p = applyScenario(ch0, { ...TI, weights: { premium: 0.5, csat: 0.5 } });
    expect(p.variableShare).toBe(SQ.variableShare);
    expect(p.clawback).toBe(0);
    expect(Object.keys(p.weights)).toEqual(['premium']);
  });
});

describe('Chapter calibration: each lesson appears', () => {
  it('Ch0: paying for accounts makes Vikram ghost; the top bonus is not the top worth', () => {
    const s = CHAPTERS[0].scenario;
    const r = playScenario(s, s.start, fast).result;
    const v = r.rms.find((x) => x.rmId === 'vikram')!;
    expect(v.allocation.GHOST).toBeGreaterThan(0);
    expect(v.bonus).toBeCloseTo(3, 1);
    expect(Math.min(...r.rms.map((x) => x.trueValueOrigin))).toBe(v.trueValueOrigin);
    const noAcc = playScenario(s, { ...s.start, weights: { premium: 1 } }, fast).result;
    expect(noAcc.rms.every((x) => x.allocation.GHOST === 0)).toBe(true);
  });
  it('Ch2: the strict rule alone displaces gaming into mis-selling', () => {
    const s = CHAPTERS[1 + 1].scenario;
    const st = scenarioState(s);
    const base = playScenario(s, s.start, fast, st);
    const strict = playScenario(s, { ...s.start, accountRule: 'strict' }, fast, st);
    expect(strict.result.desk.ghostAccounts).toBeLessThan(base.result.desk.ghostAccounts);
    expect(strict.result.desk.unsuitable).toBeGreaterThan(base.result.desk.unsuitable);
    expect(strict.value).toBeLessThan(base.value);
  });
  it('Ch3: peak season makes the hard sell expensive, and take-back + audit recover value', () => {
    const s = CHAPTERS[3].scenario;
    const st = scenarioState(s);
    const base = playScenario(s, s.start, fast, st);
    const guarded = playScenario(s, { ...s.start, clawback: 1, audit: 0.5, accountRule: 'strict' }, fast, st);
    expect(base.result.desk.unsuitable).toBeGreaterThan(0);
    expect(guarded.value).toBeGreaterThan(base.value);
  });
  it('Ch4: a balanced plan beats the status quo by a wide margin', () => {
    const c = CHAPTERS[4];
    const st = scenarioState(c.scenario);
    expect(playScenario(c.scenario, c.target!, fast, st).value - playScenario(c.scenario, c.scenario.start, fast, st).value).toBeGreaterThan(10);
  });
  it('every chapter has reachable, ordered star thresholds and its target earns three stars', () => {
    for (const c of CHAPTERS.filter((x) => x.kind !== 'year')) {
      const t = starThresholds(c.scenario, undefined, c.target);
      expect(t.one).toBeLessThan(t.two);
      expect(t.two).toBeLessThan(t.three);
      expect(starsFor(t.start, t)).toBe(0);
      expect(starsFor(playScenario(c.scenario, c.target!, fast).value, t)).toBe(3);
    }
  });
});

describe('Whisper, events and Daily Desk', () => {
  it('whisper reports a real reason from the engine', () => {
    const s = CHAPTERS[0].scenario;
    const w = whisper(s, s.start);
    expect(w.rmId).toBe('vikram');
    expect(w.reason).toBe('ACCOUNTS_CHEAP');
  });
  it('progress events are derived from results', () => {
    const r = playScenario(CHAPTERS[0].scenario, SQ, fast).result;
    const types = progressEvents(r).map((e) => e.type);
    expect(types).toContain('quarter_played');
    expect(types).toContain('gaming_spotted');
  });
  it('Daily Desk is deterministic per IST date and has 30+ modifiers', () => {
    expect(MODIFIERS.length).toBeGreaterThanOrEqual(30);
    expect(JSON.stringify(dailyScenario('2026-12-10').scenario)).toBe(JSON.stringify(dailyScenario('2026-12-10').scenario));
    expect(dailyScenario('2026-12-10').modifiers.map((m) => m.id)).not.toEqual(dailyScenario('2026-12-11').modifiers.map((m) => m.id));
    expect(istDate(new Date('2026-12-10T19:00:00Z'))).toBe('2026-12-11');
    expect(istDate(new Date('2026-12-10T18:00:00Z'))).toBe('2026-12-10');
  });
});

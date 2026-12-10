// Deterministic guards on every AI response. The engine owns the numbers.
import type { ReasonCode } from '../engine';

/** Every number in a string (handles 1,234.5 and ₹3.00L). */
export function extractNumbers(text: string): number[] {
  const out: number[] = [];
  const re = /-?\d[\d,]*(?:\.\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const n = Number(m[0].replace(/,/g, ''));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

/**
 * Each number must match an allowed number within 1%, or be a small integer ≤ 10
 * (a count of RMs, weeks or quarters). Returns the offending numbers.
 */
export function numberGuard(text: string, allowed: number[]): number[] {
  const bad: number[] = [];
  for (const n of extractNumbers(text)) {
    const abs = Math.abs(n);
    if (Number.isInteger(n) && n >= 0 && n <= 10) continue;
    const ok = allowed.some((a) => Math.abs(a - n) <= Math.max(0.01 * Math.abs(a), 0.005) || Math.abs(Math.abs(a) - abs) <= 0.01 * Math.abs(a));
    if (!ok) bad.push(n);
  }
  return bad;
}

export function disclosureGuard(disclosed: string[], released: ReasonCode[]): string[] {
  return disclosed.filter((c) => !released.includes(c as ReasonCode));
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function capWords(text: string, max: number): boolean {
  return wordCount(text) <= max;
}

/** Quotes must be exact substrings of the student's text (whitespace-normalised). */
export function isExactQuote(quote: string, source: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  const q = norm(quote).replace(/^["“']|["”']$/g, '');
  return q.length >= 3 && norm(source).includes(q);
}

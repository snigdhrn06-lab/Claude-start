import type { Persona } from './types.js';

// The six RMs. Their "type" is never shown to the student.
export const PERSONAS: Persona[] = [
  {
    id: 'ananya', name: 'Ananya Rao', k: 1.1, c: 0.1, g: 0.02, lambda: 0.03, theta: 0.5, mu: 0.3,
    tournamentWeight: 1, teamWeight: 1, fairnessQuitFast: false, tenure: 4,
    voice: 'quick, confident, a little defensive, quotes her own numbers, reads every clause',
    note: 'Fastest closer on the floor. Knows the scheme better than HR does.',
  },
  {
    id: 'rohan', name: 'Rohan Kulkarni', k: 1.0, c: 0.12, g: 0.4, lambda: 0.35, theta: 0.9, mu: 0.8,
    tournamentWeight: 1, teamWeight: 1, fairnessQuitFast: false, tenure: 17,
    voice: 'warm, unhurried, old-school, talks about clients by name, faintly weary of targets',
    note: 'Clients ask for him by name.',
  },
  {
    id: 'farah', name: 'Farah Siddiqui', k: 1.2, c: 0.1, g: 0.1, lambda: 0.15, theta: 0.5, mu: 0.5,
    tournamentWeight: 2, teamWeight: 1, fairnessQuitFast: false, tenure: 3,
    voice: 'ambitious, direct, competitive, frames everything as rankings and career moves',
    note: 'Wants your job in three years.',
  },
  {
    id: 'vikram', name: 'Vikram Shetty', k: 0.8, c: 0.25, g: 0.08, lambda: 0.03, theta: 0.4, mu: 0.4,
    tournamentWeight: 1, teamWeight: 1, fairnessQuitFast: false, tenure: 9,
    voice: 'easy-going, jokey, vague about specifics, deflects with humour',
    note: 'Reliable when watched.',
  },
  {
    id: 'meera', name: 'Meera Iyer', k: 1.15, c: 0.12, g: 0.6, lambda: 0.3, theta: 0.6, mu: 0.9,
    tournamentWeight: 1, teamWeight: 1, fairnessQuitFast: true, tenure: 7,
    voice: 'precise, principled, calm, will say plainly when something is unfair',
    note: "Won't sell what a client doesn't need.",
  },
  {
    id: 'joseph', name: "Joseph D'Souza", k: 0.95, c: 0.12, g: 0.25, lambda: 0.2, theta: 0.5, mu: 0.7,
    tournamentWeight: 1, teamWeight: 1.5, fairnessQuitFast: false, tenure: 11,
    voice: 'friendly, generous, team-minded, says "we" more than "I"',
    note: 'First to help a colleague.',
  },
];

const ROOKIE_NAMES = ['Kiran Nair', 'Aditi Menon', 'Sameer Bhat', 'Neha Pillai', 'Arjun Hegde', 'Divya Rao'];

/** Replacement hire: k = 0.75 with Joseph's preferences. */
export function makeRookie(n: number): Persona {
  const j = PERSONAS[5];
  return {
    ...j,
    id: `rookie-${n + 1}`,
    name: ROOKIE_NAMES[n % ROOKIE_NAMES.length],
    k: 0.75,
    tenure: 0,
    rookie: true,
    voice: 'eager, polite, a little nervous, new to the desk, keen to fit in',
    note: 'New hire. Still learning the products.',
  };
}

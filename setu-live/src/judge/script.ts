// The film script, following the finals deck slide by slide.
// Each chapter is a fast build (all animation) that ends on a hold: the yellow dot.
// At the hold every element of the chapter is on screen, so the presenter can pause,
// explain in depth, and move on. Times are scene seconds.

export interface Cue { from: number; to: number; text: string }
/** A cinematic accent the post pass reacts to: whip-in, impact, flash, glitch. */
export interface Beat { t: number; kind: 'hit' | 'flash' | 'glitch' | 'shake'; power?: number }
/** Colour grade: shadow and highlight tints plus a light-leak hue. */
export interface Grade { shadow: string; high: string; leak: string; amount: number }
export interface ChapterDef {
  id: string; num: string; title: string; kicker: string; summary: string;
  build: number; // seconds of animation before the hold
  linger: number; // seconds the finished board plays on when auto-hold is off
  cues: Cue[]; beats: Beat[]; grade: Grade; slide: number;
}

const COOL: Grade = { shadow: '#06204A', high: '#FFB45A', leak: '#5B7CFF', amount: 1 };
const DANGER: Grade = { shadow: '#2A0710', high: '#FF9A6A', leak: '#EF5350', amount: 1 };
const TEAL: Grade = { shadow: '#032A2A', high: '#FFD08A', leak: '#35D0BA', amount: 1 };
const GOLD: Grade = { shadow: '#1A1030', high: '#FFD27A', leak: '#F6B94A', amount: 1.1 };

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'title', num: '00', title: 'Setu', kicker: 'SETU · सेतु · THE BRIDGE', slide: 1,
    summary: 'The problem in 100 dots. A bridge from accounts opened to accounts used.',
    build: 12, linger: 2.5, grade: GOLD,
    beats: [{ t: 0.15, kind: 'flash', power: 0.6 }, { t: 3.2, kind: 'hit', power: 0.7 }, { t: 5.6, kind: 'glitch', power: 0.8 }, { t: 8.4, kind: 'hit', power: 0.6 }],
    cues: [
      { from: 0.8, to: 3.4, text: '59.7 crore Jan Dhan accounts. Access is solved.' },
      { from: 3.6, to: 7.6, text: 'Shrink India to 100 accounts. 26 have not been used in two years.' },
      { from: 7.8, to: 11.8, text: 'Setu is the bridge from accounts opened to accounts used.' },
    ],
  },
  {
    id: 'problem', num: '01', title: 'One in four goes quiet', kicker: 'THE PROBLEM', slide: 2,
    summary: 'Two years in one district: a quarter of the lights go out. Sunita is one of them.',
    build: 16, linger: 2.5, grade: DANGER,
    beats: [{ t: 0.1, kind: 'flash', power: 0.5 }, { t: 6.8, kind: 'hit', power: 0.8 }, { t: 9.6, kind: 'glitch', power: 0.6 }, { t: 12.2, kind: 'hit', power: 0.9 }, { t: 13, kind: 'shake', power: 0.6 }],
    cues: [
      { from: 0.6, to: 6.4, text: 'Simulated district, 24 months. Gold is in use. Red is quiet. Grey is inoperative.' },
      { from: 6.6, to: 11.6, text: 'Nationally 15.37 crore accounts are inoperative. 26%.' },
      { from: 11.8, to: 15.8, text: 'Sunita\'s pension arrives. Her fingerprint keeps failing. Her money is stuck.' },
    ],
  },
  {
    id: 'evidence', num: '02', title: 'The evidence', kicker: 'IT IS GETTING WORSE', slide: 3,
    summary: 'Dormancy is rising again. More accounts opened, more went quiet. Camps did not fix it.',
    build: 13, linger: 2.5, grade: DANGER,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 1.6, kind: 'hit', power: 0.5 }, { t: 4.2, kind: 'hit', power: 0.5 }, { t: 6.6, kind: 'hit', power: 0.5 }, { t: 9, kind: 'hit', power: 0.5 }, { t: 11, kind: 'glitch', power: 0.7 }],
    cues: [
      { from: 0.6, to: 4, text: 'Dormancy fell to 14.3% in 2021. It has climbed back to 26%.' },
      { from: 4.2, to: 8.6, text: '+3.01 crore opened in a year. +2.33 crore went inoperative.' },
      { from: 8.8, to: 12.8, text: '2.67 lakh camps opened more accounts. They did not get them used.' },
    ],
  },
  {
    id: 'gap', num: '03', title: 'The gap nobody owns', kicker: 'ECOSYSTEM GAP', slide: 4,
    summary: 'Every scheme acts at opening and funding. Nobody acts at use. Four systems, no shared view.',
    build: 14, linger: 2.5, grade: COOL,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 3.4, kind: 'glitch', power: 0.9 }, { t: 3.5, kind: 'shake', power: 0.5 }, { t: 7.2, kind: 'hit', power: 0.6 }, { t: 10.4, kind: 'hit', power: 0.6 }],
    cues: [
      { from: 0.6, to: 4.8, text: 'Schemes pay at opening and at funding. Nobody is paid when she uses it.' },
      { from: 5, to: 9.6, text: 'Bank, NPCI, PFMS and the agent each see one slice. No one sees why.' },
      { from: 9.8, to: 13.8, text: 'Three root causes. Setu changes each one, on rails that already exist.' },
    ],
  },
  {
    id: 'setu', num: '04', title: 'How Setu works', kicker: 'THE SOLUTION', slide: 5,
    summary: 'Inside each bank, monthly: score, estimate the cause, share only a coded flag. Five tests first.',
    build: 18, linger: 3, grade: TEAL,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 2.6, kind: 'hit', power: 0.5 }, { t: 6.6, kind: 'hit', power: 0.6 }, { t: 10.2, kind: 'glitch', power: 0.5 }, { t: 14.6, kind: 'hit', power: 0.8 }],
    cues: [
      { from: 0.6, to: 6, text: 'Setu runs inside each bank, once a month, on data the bank already holds.' },
      { from: 6.2, to: 10.2, text: 'Six signals. A risk score and a likely cause. Only a coded flag leaves the bank.' },
      { from: 10.4, to: 17.8, text: 'Five tests before anyone acts. Use means her own transactions in 3 of 6 months.' },
    ],
  },
  {
    id: 'fix', num: '05', title: 'The right fix for each cause', kicker: 'CAUSE → FIX → RAIL', slide: 6,
    summary: 'Each cause maps to a fix on an existing rail, routed to the agent, SHG or branch.',
    build: 15, linger: 2.5, grade: COOL,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 1.2, kind: 'hit', power: 0.4 }, { t: 7.4, kind: 'glitch', power: 0.6 }, { t: 10.8, kind: 'hit', power: 0.7 }],
    cues: [
      { from: 0.6, to: 7, text: 'Same silence, six causes. Each cause has its own fix on a rail that already exists.' },
      { from: 7.2, to: 10.6, text: 'Flags route to whoever can fix that cause.' },
      { from: 10.8, to: 14.8, text: 'A work list inside the agent\'s existing BC device or app. Not a new app.' },
    ],
  },
  {
    id: 'sunita', num: '06', title: 'Sunita, with Setu', kicker: 'ONE ACCOUNT, FIVE STEPS', slide: 6,
    summary: 'Flag, diagnose, act, confirm, outcome. Iris instead of fingerprint. Her light turns gold.',
    build: 15, linger: 2.5, grade: GOLD,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 5.2, kind: 'hit', power: 0.6 }, { t: 7.8, kind: 'flash', power: 0.9 }, { t: 7.8, kind: 'shake', power: 0.4 }, { t: 11.6, kind: 'hit', power: 0.6 }],
    cues: [
      { from: 0.6, to: 5, text: 'Setu\'s first month: flagged, likely cause fingerprint. Her name goes on the agent\'s list.' },
      { from: 5.2, to: 10.4, text: 'Iris on the AePS rail. Pension withdrawn, approved by Sunita herself.' },
      { from: 10.6, to: 14.8, text: 'The right fix works most of the time. The wrong fix almost never does.' },
    ],
  },
  {
    id: 'pay', num: '07', title: 'Count use, pay for use', kicker: 'SCORECARD AND INCENTIVES', slide: 6,
    summary: 'Banks scored on accounts in use. Agents paid ₹100 per account in use, after 3 of 6 months.',
    build: 13, linger: 2.5, grade: COOL,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 2.8, kind: 'hit', power: 0.8 }, { t: 7, kind: 'hit', power: 0.6 }, { t: 10.4, kind: 'glitch', power: 0.6 }],
    cues: [
      { from: 0.6, to: 4.8, text: 'Last year: +3.01 crore opened, only +0.68 crore more in use.' },
      { from: 5, to: 9.4, text: 'Score banks on net active account growth. Pay agents ₹100 per account in use.' },
      { from: 9.6, to: 12.8, text: 'Paid after 3 of 6 months. Back-checks. Suspicious patterns hold the payout.' },
    ],
  },
  {
    id: 'pilot', num: '08', title: 'Prove it first', kicker: 'FEASIBILITY', slide: 7,
    summary: 'A staged roadmap, a randomised pilot in 8 blocks, ₹1.37 crore, clear owners.',
    build: 15, linger: 2.5, grade: TEAL,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 3.6, kind: 'hit', power: 0.5 }, { t: 7.6, kind: 'hit', power: 0.6 }, { t: 11.2, kind: 'hit', power: 0.5 }],
    cues: [
      { from: 0.6, to: 4.6, text: 'Stage 0 to Stage 3, 2027 to 2030, each stage gated by evidence.' },
      { from: 4.8, to: 10.6, text: 'Pilot: 8 blocks in Bihar and UP, three groups, randomised. One number: her own use.' },
      { from: 10.8, to: 14.8, text: '₹1.37 crore. Each piece has an owner that exists today.' },
    ],
  },
  {
    id: 'impact', num: '09', title: 'The payoff, and the stop rule', kicker: 'IMPACT', slide: 8,
    summary: 'About 18 lakh accounts kept in use a year at ₹239 each. If it does not work, it stops.',
    build: 15, linger: 2.5, grade: GOLD,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 5.2, kind: 'hit', power: 0.9 }, { t: 5.3, kind: 'shake', power: 0.5 }, { t: 9.4, kind: 'hit', power: 0.5 }, { t: 12.4, kind: 'glitch', power: 0.6 }],
    cues: [
      { from: 0.6, to: 5, text: '2.26 crore go quiet each year. About 0.90 crore can be reached.' },
      { from: 5.2, to: 10, text: 'Mid case: about 18 lakh kept in use, at ₹239 each, against about ₹250 to open one.' },
      { from: 10.2, to: 14.8, text: 'The stop rule: if her own use does not rise, it does not scale.' },
    ],
  },
  {
    id: 'close', num: '10', title: 'From opened to used', kicker: 'सेतु · SETU', slide: 9,
    summary: 'India has solved access. Setu makes the system count, and act on, use.',
    build: 12, linger: 4, grade: GOLD,
    beats: [{ t: 0.1, kind: 'flash', power: 0.4 }, { t: 4.4, kind: 'flash', power: 1 }, { t: 4.4, kind: 'shake', power: 0.5 }, { t: 8.2, kind: 'hit', power: 0.7 }],
    cues: [
      { from: 0.8, to: 4.2, text: 'One account at a time, the district lights up.' },
      { from: 4.6, to: 11.8, text: 'India has solved access. Setu makes the system count, and act on, use.' },
    ],
  },
];

export const BUILD_TOTAL = CHAPTERS.reduce((s, c) => s + c.build, 0);

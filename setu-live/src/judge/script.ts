// The film script: chapters, durations and caption cues (in scene seconds).
// Narration audio, if present (public/audio/chNN.mp3), plays against the same timeline.

export interface Cue { from: number; to: number; text: string }
export interface ChapterDef { id: string; num: string; title: string; summary: string; duration: number; express?: number; cues: Cue[] }

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'cold-open', num: '00', title: 'Cold open', summary: '59.7 crore accounts, rendered as light.', duration: 25, express: 8,
    cues: [
      { from: 2.5, to: 7, text: 'Every point of light is one account in a synthetic district. 60,000 of them.' },
      { from: 8, to: 15, text: 'India has opened 59.7 crore Jan Dhan accounts.' },
      { from: 15.5, to: 21, text: 'Opening accounts is solved. Getting them used is not.' },
    ],
  },
  {
    id: 'quiet', num: '01', title: 'The quiet', summary: 'Two years in one district. One in four lights goes out.', duration: 40, express: 15,
    cues: [
      { from: 2, to: 9, text: 'Gold means she used her account this season. Red means it has gone quiet. Grey: inoperative, 24 months without her own transaction.' },
      { from: 10, to: 20, text: 'Watch 24 months pass. When an agent stops working, a whole cluster goes dark.' },
      { from: 21, to: 29, text: 'Nationally, 15.37 crore accounts are inoperative. That is 26%.' },
      { from: 30, to: 39, text: 'One in four went quiet. Nobody knows why, account by account.' },
    ],
  },
  {
    id: 'sunita', num: '02', title: 'Meet Sunita', summary: 'One light, 24 months. Her money arrives. She can\'t get it out.', duration: 35,
    cues: [
      { from: 2, to: 8, text: 'This is one of those lights. We will call her Sunita. She is synthetic, but her pattern is common.' },
      { from: 9, to: 17, text: 'Her pension arrives every month. The balance climbs.' },
      { from: 17.5, to: 25, text: 'At the agent, her fingerprint fails. Once. Twice. A third time.' },
      { from: 26, to: 34, text: 'Her own transactions stop. She still tries now and then, and every try fails. Her money arrives. She can\'t get it out.' },
    ],
  },
  {
    id: 'causes', num: '03', title: 'Same silence, different causes', summary: 'Quiet accounts split into six causes, each with its own signature.', duration: 40, express: 15,
    cues: [
      { from: 2, to: 9, text: 'Take every quiet account in the district and ask why.' },
      { from: 10, to: 20, text: 'The silence looks the same. The causes are not.' },
      { from: 20.5, to: 29, text: 'Each cause leaves a signature in data the bank already holds.' },
      { from: 30, to: 39, text: 'Same symptom. Different causes. Different fixes.' },
    ],
  },
  {
    id: 'gap', num: '04', title: 'The gap', summary: 'Four systems, each seeing one slice. The deadlines are now.', duration: 30,
    cues: [
      { from: 2, to: 12, text: 'The bank, NPCI, the government and the local agent each see one slice. Nobody sees the whole account.' },
      { from: 13, to: 21, text: 'Meanwhile RBI\'s strategy asks for exactly this, and the deadlines are this month.' },
      { from: 22, to: 29.5, text: 'The targets are set. The tool to hit them doesn\'t exist yet.' },
    ],
  },
  {
    id: 'cycle', num: '05', title: "Setu's monthly cycle", summary: 'Extract, features, score, cause, privacy. Running on the synthetic data.', duration: 80, express: 40,
    cues: [
      { from: 2, to: 13, text: 'Setu runs inside each bank, once a month, on the extract banks already build for RBI.' },
      { from: 14, to: 23.5, text: 'Each account becomes a row of features. Tier 1 is the bank\'s own data, available on day one.' },
      { from: 24, to: 37.5, text: 'A risk model scores every account. We hold it to five tests before anyone uses it.' },
      { from: 38, to: 49.5, text: 'Tier 1 alone passes. Adding the NPCI mapper and PFMS data sharpens the cause.' },
      { from: 50, to: 61.5, text: 'For each flagged account Setu estimates the likely cause, and shows its reasons.' },
      { from: 62, to: 71, text: 'Names, numbers and balances stay inside the bank. Only a coded flag leaves.' },
      { from: 71.5, to: 79.5, text: 'Any village group too small to protect identity is held back.' },
    ],
  },
  {
    id: 'route', num: '06', title: 'From flag to doorstep', summary: 'Flags land on villages and route to agents, SHGs and branches.', duration: 40, express: 15,
    cues: [
      { from: 2, to: 10, text: 'Coded flags land on villages.' },
      { from: 10.5, to: 19.5, text: 'Each one routes to whoever can fix that cause: an agent, an SHG sakhi or the branch.' },
      { from: 20, to: 30, text: 'The agent gets a ranked work list inside the BC app she already uses.' },
      { from: 30.5, to: 39.5, text: 'Likely reason, suggested fix, and the existing rail it runs on.' },
    ],
  },
  {
    id: 'visit', num: '07', title: "Sunita's visit", summary: 'Iris instead of fingerprint. Her own transactions return.', duration: 30, express: 12,
    cues: [
      { from: 1.5, to: 9, text: 'The agent brings an iris scanner. The AePS rail already supports it.' },
      { from: 9.5, to: 18, text: 'Pension withdrawn, approved by Sunita herself. Then again the next month.' },
      { from: 18.5, to: 29.5, text: 'The right fix works most of the time. The wrong fix almost never does. That is why the cause matters.' },
    ],
  },
  {
    id: 'accountability', num: '08', title: 'Who answers for it', summary: 'Banks scored on accounts used. Agents paid for each one brought into use.', duration: 30, express: 10,
    cues: [
      { from: 2, to: 14, text: 'Each bank is scored on Net Active Account Growth, by district and by gender.' },
      { from: 14.5, to: 22, text: 'Agents earn ₹100 for each account brought into use, paid only after 3 of 6 months of her own use.' },
      { from: 22.5, to: 29.5, text: 'Random back-checks. Suspicious patterns hold the payout.' },
    ],
  },
  {
    id: 'pilot', num: '09', title: 'Prove it first', summary: 'A randomised pilot with a stop rule.', duration: 30,
    cues: [
      { from: 2, to: 9, text: 'Before scaling, a randomised pilot: agent areas split into three arms.' },
      { from: 9.5, to: 19, text: 'We watch one number: women\'s own use of their accounts.' },
      { from: 19.5, to: 29.5, text: 'If it doesn\'t work, it doesn\'t scale.' },
    ],
  },
  {
    id: 'close', num: '10', title: 'Scale and close', summary: 'From accounts opened to accounts used.', duration: 30, express: 5,
    cues: [
      { from: 1.5, to: 9, text: 'Each year about 2.26 crore accounts go quiet. Setu can keep about 18 lakh of them in use.' },
      { from: 9.5, to: 18, text: 'At ₹166 to ₹441 per account, against about ₹250 to open one.' },
      { from: 19, to: 29.5, text: 'Setu. From accounts opened to accounts used.' },
    ],
  },
];

export const FULL_LENGTH = CHAPTERS.reduce((s, c) => s + c.duration, 0);

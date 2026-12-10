// Chapter list for The Setu Experience. Order, labels and step counts live here only.
// Components are attached in chapters/index.ts so this file stays import-free.

export interface ChapterMeta {
  num: string;
  /** label in the chapter navigator */
  nav: string;
  /** eyebrow title */
  title: string;
  /** the line the chapter is built around */
  headline: string;
  intro: string;
  /** names of the steps, in order; the presenter moves through them with → */
  steps: string[];
  /** seconds per step while playing */
  dwell: number;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    num: '00', nav: 'The Gap', title: 'The Gap',
    headline: 'India has solved access. The next step is use.',
    intro: 'One hundred markers stand for every Jan Dhan account. Watch which ones are in use.',
    steps: ['All accounts', 'Use and silence', 'The insight'], dwell: 7,
  },
  {
    num: '01', nav: 'Sunita', title: 'Meet Sunita',
    headline: 'One orange marker has a name.',
    intro: 'Sunita lives in a village in rural Uttar Pradesh. Her pension reaches her account. She cannot reach it.',
    steps: ['Sunita', 'Pension credited', 'Visits her agent', 'Fingerprint fails', 'Tries again', 'Fails again', 'Money out of reach', 'Months pass', 'Heading to inactivity'], dwell: 3.2,
  },
  {
    num: '02', nav: 'The Blind System', title: 'The Blind System',
    headline: 'Four institutions. Four partial views.',
    intro: 'Each one sees part of what is happening to Sunita. None of them sees all of it in time.',
    steps: ['Four views', 'One picture, a gap in the middle', 'What is missing'], dwell: 7,
  },
  {
    num: '03', nav: 'The Setu Engine', title: 'The Setu Engine',
    headline: 'An early-warning layer on data banks already have.',
    intro: 'Setu runs once a month inside the bank and passes out one coded flag per account at risk.',
    steps: ['Tier 1 inside the bank', 'A monthly run', 'Optional tiers', 'Start with Tier 1'], dwell: 7,
  },
  {
    num: '04', nav: 'Six Signals', title: 'Six Signals',
    headline: 'What tells Setu an account is about to go quiet?',
    intro: 'Six signals, each visible in data the system already holds. Select one to see why it matters.',
    steps: ['The six signals', "Sunita's signals", 'Into the model', 'The estimate'], dwell: 6.5,
  },
  {
    num: '05', nav: 'Privacy', title: 'Privacy by Design',
    headline: 'The data stays where it belongs.',
    intro: 'Raw records never leave the bank. Only a small coded flag crosses to the Setu hub.',
    steps: ['Two zones', 'Build the coded flag', 'The flag crosses', 'Four principles'], dwell: 6.5,
  },
  {
    num: '06', nav: 'The Right Fix', title: 'The Right Fix',
    headline: 'Every cause gets its own intervention.',
    intro: 'Six likely causes, six different fixes, each on a rail that already exists. Select a cause.',
    steps: ['Six causes, six fixes', "Sunita's cause"], dwell: 8,
  },
  {
    num: '07', nav: 'Sunita with Setu', title: 'Sunita with Setu',
    headline: 'From a failed fingerprint to meaningful use.',
    intro: 'The same Sunita, the same village. This time the early signs are read in time.',
    steps: ['Flag', 'Diagnose', 'Act', 'Confirm', 'Outcome', 'What counts'], dwell: 6,
  },
  {
    num: '08', nav: 'The Pilot', title: 'The Pilot',
    headline: 'Prove it in eight blocks before scaling to 59 crore accounts.',
    intro: 'A randomised pilot that can say no. Select a group to see what it receives.',
    steps: ['Eight blocks', 'Three random groups', 'Roadmap', 'Budget', 'Stop rule'], dwell: 7,
  },
  {
    num: '09', nav: 'The Payoff', title: 'The Payoff',
    headline: 'Count accounts used, not accounts opened.',
    intro: 'Scenario estimates from the team model. Switch scenarios to see the range.',
    steps: ['Every year', 'The mid case', 'Scenarios', 'Stop rule', 'Setu'], dwell: 7,
  },
];

export const LAST = CHAPTERS.length - 1;
export const lastStep = (ch: number) => CHAPTERS[ch].steps.length - 1;

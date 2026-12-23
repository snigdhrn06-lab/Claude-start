import type { Slide } from './types.ts'

/**
 * Sample lecture slides written for this demo. scripts/make-demo-pdfs.mjs prints
 * them into real PDFs in public/demo, and the in-app slide viewer reads the same data,
 * so "Slide 14" on screen is page 14 of the file.
 */
export interface DemoDeck {
  id: string
  courseId: string
  name: string
  title: string
  week: number
  slides: Slide[]
}

export const DECKS: DemoDeck[] = [
  {
    id: 'eco-u1', courseId: 'eco', name: 'ECO_Unit1_Demand.pdf', title: 'Unit 1: Demand', week: 1,
    slides: [
      { title: 'Unit 1: Demand', lines: ['What demand is, what moves it, and what shifts it.'] },
      { title: 'What demand means', lines: [
        'Demand is the quantity of a good that buyers are willing and able to buy at a given price, in a given period.',
        'Wanting a thing without the money to pay for it is not demand.' ] },
      { title: 'The law of demand', lines: [
        'Other things equal, when the price of a good rises, the quantity demanded falls.',
        'The link holds while income, tastes and other prices stay the same.' ] },
      { title: 'Movement or shift?', lines: [
        "A change in the good's own price causes a movement along the demand curve.",
        'A change in income, tastes or the price of related goods shifts the whole curve.' ] },
      { title: 'Related goods', lines: [
        'Tea and coffee are substitutes: when coffee gets dearer, demand for tea rises.',
        'Printers and ink are complements: when printers get dearer, demand for ink falls.' ] },
    ],
  },
  {
    id: 'eco-u2', courseId: 'eco', name: 'ECO_Unit2_Elasticity.pdf', title: 'Unit 2: Price elasticity', week: 10,
    slides: [
      { title: 'Unit 2: Price elasticity of demand', lines: ['How strongly do buyers react when the price moves?'] },
      { title: 'Why we need it', lines: [
        'The law of demand gives the direction of the change.',
        'Elasticity gives the size of the change.' ] },
      { title: 'The formula', lines: [
        'Price elasticity of demand (PED) is the percentage change in quantity demanded divided by the percentage change in price.',
        'We ignore the minus sign when we compare sizes.' ] },
      { title: 'A quick calculation', lines: [
        'Price falls by 10% and quantity demanded rises by 20%.',
        'PED = 20 ÷ 10 = 2.' ] },
      { title: 'Elastic demand', lines: [
        'Demand is elastic when PED is greater than 1.',
        'Quantity changes by a bigger percentage than price.' ] },
      { title: 'Inelastic demand', lines: [
        'Demand is inelastic when PED is less than 1.',
        'Quantity changes by a smaller percentage than price.' ] },
      { title: 'Unit elastic demand', lines: [
        'PED equals 1. Price and quantity change by the same percentage.' ] },
      { title: 'The two extremes', lines: [
        'Perfectly inelastic: quantity does not react to price at all.',
        'Perfectly elastic: any price rise takes demand to zero.' ] },
      { title: 'What decides it: substitutes', lines: [
        'A good with many close substitutes tends to have more elastic demand.' ] },
      { title: 'What decides it: necessity', lines: [
        'Necessities such as salt tend to have inelastic demand.' ] },
      { title: 'What decides it: time', lines: [
        'Demand is usually more elastic in the long run, because buyers have time to find alternatives.' ] },
      { title: 'Total revenue', lines: [
        'Total revenue = price × quantity sold.',
        'Revenue is not profit. Profit also depends on costs.' ] },
      { title: 'When does a price rise pay?', lines: [
        'If demand is inelastic, a price rise increases total revenue.',
        'If demand is elastic, a price rise lowers total revenue.' ] },
      { title: 'When does a price cut pay?', lines: [
        'A price cut raises total revenue only if demand is elastic (PED greater than 1).',
        'If demand is inelastic, the same price cut lowers total revenue.',
        'At unit elasticity, total revenue does not change.' ] },
      { title: 'Worked example: a samosa stall', lines: [
        'Price falls from ₹20 to ₹18, a 10% cut. The stall was selling 100 plates.',
        'Elastic case: sales rise to 130 plates. Revenue goes from ₹2,000 to ₹2,340.',
        'Inelastic case: sales rise to 104 plates. Revenue goes from ₹2,000 to ₹1,872.' ] },
    ],
  },
  {
    id: 'acc-u1', courseId: 'acc', name: 'ACC_Unit1_Foundations.pdf', title: 'Unit 1: Foundations', week: 1,
    slides: [
      { title: 'Unit 1: Foundations of accounting', lines: ['The equation, the two sides, and the cost of using things up.'] },
      { title: 'The accounting equation', lines: [
        'Assets = Capital + Liabilities, after every transaction.',
        'A loan increases cash and increases liabilities by the same amount.',
        'Buying furniture for cash swaps one asset for another, so total assets do not change.' ] },
      { title: 'Debit and credit', lines: [
        'Debit means the left side of an account. Credit means the right side.',
        'An increase in an asset is debited.',
        'An increase in a liability or in capital is credited.' ] },
      { title: 'Depreciation', lines: [
        'Depreciation spreads the cost of a fixed asset over its useful life.',
        'It is a non-cash expense: no money leaves the business when depreciation is charged.' ] },
      { title: 'Capital or revenue expenditure?', lines: [
        'Capital expenditure gives benefit for more than one year.',
        'Revenue expenditure is used up within the year.' ] },
    ],
  },
  {
    id: 'acc-u2', courseId: 'acc', name: 'ACC_Unit2_FinalAccounts.pdf', title: 'Unit 2: Towards final accounts', week: 9,
    slides: [
      { title: 'Unit 2: Towards final accounts', lines: ['What profit says, what it hides, and what a tally proves.'] },
      { title: 'The accrual concept', lines: [
        'Revenue is recorded when it is earned, not when the cash is received.',
        'Expenses are recorded when they are incurred, not when they are paid.' ] },
      { title: 'Profit is not cash', lines: [
        'A business can show a profit and still run out of cash.',
        'Credit sales add to profit today, but the cash may arrive months later.' ] },
      { title: 'What a trial balance proves', lines: [
        'A trial balance that agrees shows that total debits equal total credits.',
        'It does not prove that the books are free of errors.' ] },
      { title: 'Errors it cannot catch', lines: [
        'A transaction left out completely does not disturb the trial balance.',
        'Neither its debit nor its credit was recorded, so both totals stay equal.' ] },
    ],
  },
  {
    id: 'biz-u1', courseId: 'biz', name: 'BM_Unit1_PlanningOrganising.pdf', title: 'Unit 1: Planning and organising', week: 2,
    slides: [
      { title: 'Unit 1: Planning and organising', lines: ['Deciding ahead, sharing work, and who answers for it.'] },
      { title: 'Planning', lines: [
        'Planning decides in advance what to do, how to do it, when to do it and who will do it.',
        'Planning reduces uncertainty. It cannot remove it.' ] },
      { title: 'Delegation', lines: [
        'A manager can delegate authority, but final accountability stays with the manager.' ] },
      { title: 'Span of control', lines: [
        'Span of control is the number of subordinates who report directly to one manager.',
        'A wide span gives a flatter organisation with fewer levels.' ] },
      { title: 'Centralised or decentralised?', lines: [
        'Centralisation keeps decision-making authority at the top.',
        'Decentralisation spreads it to lower levels.' ] },
    ],
  },
  {
    id: 'biz-u2', courseId: 'biz', name: 'BM_Unit2_Motivation.pdf', title: 'Unit 2: Motivation', week: 10,
    slides: [
      { title: 'Unit 2: Motivation', lines: ['Why people put in effort, and why pay is only part of it.'] },
      { title: "Maslow's hierarchy", lines: [
        'Maslow arranged human needs in five levels, from physiological needs to self-actualisation.' ] },
      { title: "Herzberg's two factors", lines: [
        'Hygiene factors such as salary and working conditions prevent dissatisfaction, but they do not motivate on their own.',
        'Motivators such as recognition, achievement and growth lead to satisfaction.' ] },
      { title: 'Leadership styles', lines: [
        'An autocratic leader decides alone. A democratic leader consults the team before deciding.',
        'No single style suits every situation.' ] },
    ],
  },
  {
    id: 'st-u1', courseId: 'st', name: 'STAT_Unit1_DescribingData.pdf', title: 'Unit 1: Describing data', week: 2,
    slides: [
      { title: 'Unit 1: Describing data', lines: ['Where the middle is, and how spread out everyone else is.'] },
      { title: 'The mean', lines: [
        'The mean uses every value, so one extreme value can pull it far from the typical value.',
        'Example, monthly pay in ₹ thousand: 20, 22, 24, 26, 208. The mean is 60.' ] },
      { title: 'The median', lines: [
        'The median is the middle value once the data is in order.',
        'The median is hardly affected by extreme values. In the pay example it is 24.' ] },
      { title: 'Standard deviation', lines: [
        'Standard deviation measures how far values typically lie from the mean.',
        'Two classes can have the same mean and very different standard deviations.',
        'A standard deviation of zero means every value is the same.' ] },
    ],
  },
  {
    id: 'st-u2', courseId: 'st', name: 'STAT_Unit2_RelationshipsSamples.pdf', title: 'Unit 2: Relationships and samples', week: 7,
    slides: [
      { title: 'Unit 2: Relationships and samples', lines: ['When things move together, and who you asked.'] },
      { title: 'The correlation coefficient', lines: [
        'The correlation coefficient r lies between −1 and +1.',
        'The sign shows the direction. The size, ignoring the sign, shows the strength.' ] },
      { title: 'Correlation and causation', lines: [
        'Correlation does not prove causation.',
        'A third factor may be driving both variables.' ] },
      { title: 'Sampling', lines: [
        'A large sample does not fix a biased method of selection.',
        'Random selection gives every member of the population a known chance of being chosen.' ] },
      { title: 'Reading r', lines: [
        'r = −0.9 shows a stronger relationship than r = +0.4.' ] },
    ],
  },
]

export const deckById = (id: string) => DECKS.find((d) => d.id === id)

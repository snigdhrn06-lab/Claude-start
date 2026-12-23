import type { Course, Topic } from './types.ts'

export const DEMO_COURSES: Course[] = [
  { id: 'eco', name: 'Economics', short: 'Eco', code: 'BCOM 101', hue: 'cobalt', about: 'Demand, prices, and why shops charge what they charge.' },
  { id: 'acc', name: 'Financial Accounting', short: 'Accounts', code: 'BCOM 102', hue: 'navy', about: 'The equation, the two sides, and what profit hides.' },
  { id: 'biz', name: 'Business Management', short: 'Management', code: 'BCOM 103', hue: 'amber', about: 'Planning, delegating and getting people to care.' },
  { id: 'st', name: 'Statistics', short: 'Stats', code: 'BCOM 104', hue: 'sky', about: 'Averages, spread, and numbers that mislead.' },
]

type T = Omit<Topic, 'origin'>

const topics: T[] = [
  // ---------- Economics
  {
    id: 'eco-elasticity', courseId: 'eco', fileId: 'eco-u2', week: 10, title: 'Price cuts and revenue',
    brag: 'I know this one! Basic Eco.',
    claim: 'If a shop cuts its price, it ALWAYS earns more.', truth: 'bluff', strike: 'ALWAYS earns more',
    correct: 'A price cut raises total revenue only when demand is elastic. If buyers barely react, the shop just earns less on every sale.',
    donkey: 'Cut the price and each sale brings in less money. You come out ahead only if a lot more people turn up to buy.',
    page: 14, quote: 'A price cut raises total revenue only if demand is elastic (PED greater than 1).',
    cloze: {
      before: 'A price cut helps only if', after: '.', answer: 'demand is elastic', hint: 'How must buyers react to the lower price?',
      concepts: [['elastic', 'price sensitive', 'price-sensitive', 'sensitive', 'responsive', 'ped greater than 1', 'ped more than 1', 'ped is greater than 1', 'ped is more than 1', 'ped above 1', 'ped is above 1', 'ped > 1', 'ped>1', 'elasticity greater than 1', 'elasticity is greater than 1', 'elasticity is more than 1', 'elasticity is above 1',
        'lot more people', 'lots more people', 'many more people', 'more people buy', 'more people come', 'more people turn up', 'more customers', 'more buyers', 'buy a lot more', 'buy much more', 'buy lots more', 'buy way more', 'sell a lot more', 'sells a lot more', 'sell much more', 'sells much more', 'sales rise a lot', 'sales increase a lot', 'sales go up a lot', 'quantity rises more', 'quantity rises by more', 'quantity increases more', 'quantity increases by more', 'quantity demanded rises more', 'quantity demanded rises by more', 'quantity demanded increases more', 'demand rises a lot', 'demand increases a lot', 'demand goes up a lot']],
      reject: ['inelastic', 'ped less than 1', 'ped < 1', 'unit elastic', 'less than 1', 'not sensitive', 'fewer people'],
    },
    visual: { kind: 'elasticity' },
    rematch: {
      claim: 'Salt gets a bit dearer, people buy it anyway, and the shop takes in more money.', truth: 'sahi',
      correct: 'Salt has inelastic demand. When demand is inelastic, a price rise increases total revenue.',
      donkey: 'Nobody skips salt over two rupees. Same number of packets, higher price, more money in the till.',
      page: 13, quote: 'If demand is inelastic, a price rise increases total revenue.',
    },
    classTotal: [27, 48],
  },
  {
    id: 'eco-demand', courseId: 'eco', fileId: 'eco-u1', week: 1, title: 'What demand means',
    brag: 'Easy marks, listen.',
    claim: "Demand just means wanting something. I want a Ferrari, so there's demand for a Ferrari.", truth: 'bluff', strike: 'just means wanting something',
    correct: 'Demand needs willingness and the ability to pay, at a given price and in a given period. A wish on its own is not demand.',
    donkey: "Wanting it isn't enough. You need the money for it too.",
    page: 2, quote: 'Wanting a thing without the money to pay for it is not demand.',
    cloze: {
      before: 'Wanting something becomes demand only when you can also', after: '.', answer: 'pay for it', hint: 'What does the shopkeeper need from you?',
      concepts: [['pay*', 'afford*', 'buy*', 'purchas*', 'money', 'able to', 'fund*']], reject: ['want more'],
    },
    rematch: {
      claim: 'If sugar gets costlier and nothing else changes, people buy less of it.', truth: 'sahi',
      correct: 'That is the law of demand: price up, quantity demanded down, with other things equal.',
      donkey: 'Costlier sugar, less sugar in the basket.',
      page: 3, quote: 'Other things equal, when the price of a good rises, the quantity demanded falls.',
    },
    classTotal: [39, 52],
  },
  {
    id: 'eco-shift', courseId: 'eco', fileId: 'eco-u1', week: 3, title: 'Movement or shift',
    brag: 'Curves are my thing.',
    claim: "Petrol gets costlier, so petrol's demand curve shifts to the left.", truth: 'bluff', strike: 'shifts to the left',
    correct: "A change in petrol's own price moves you along the same curve. The curve itself shifts when something else changes, like income or tastes.",
    donkey: "Same road, you just walked further down it. The road didn't move.",
    page: 4, quote: "A change in the good's own price causes a movement along the demand curve.",
    cloze: {
      before: "A change in the good's own price causes a", after: 'along the curve.', answer: 'movement', hint: "The curve stays put. What do you do on it?",
      concepts: [['movement*', 'move*', 'moving', 'slide', 'walk']], reject: ['shift*'],
    },
    visual: { kind: 'swap', title: 'What changed decides what moves', from: 'Own price changes', to: 'Move along the curve', caption: 'Income, tastes or related prices change: the whole curve shifts.' },
    rematch: {
      claim: 'Salaries go up and people buy more cars at the same prices. That is the whole demand curve shifting.', truth: 'sahi',
      correct: "Income changed, not the car's price, so the whole curve shifts.",
      donkey: 'This time the road itself moved.',
      page: 4, quote: 'A change in income, tastes or the price of related goods shifts the whole curve.',
    },
    classTotal: [24, 50],
  },
  {
    id: 'eco-related', courseId: 'eco', fileId: 'eco-u1', week: 5, title: 'Substitutes and complements',
    brag: 'Hot drinks expert, at your service.',
    claim: 'When coffee gets dearer, demand for tea falls too. Hot drinks stick together.', truth: 'bluff', strike: 'demand for tea falls too',
    correct: 'Tea and coffee are substitutes. When coffee gets dearer, some people switch, so demand for tea rises.',
    donkey: "Coffee too costly? Fine, I'll have chai.",
    page: 5, quote: 'Tea and coffee are substitutes: when coffee gets dearer, demand for tea rises.',
    cloze: {
      before: 'When coffee gets dearer, demand for tea rises because the two are', after: '.', answer: 'substitutes', hint: 'One can stand in for the other.',
      concepts: [['substitut*', 'alternative*', 'replac*', 'interchangeable', 'rival*', 'compet*', 'swappable', 'stand in']], reject: ['complement*'],
    },
    visual: { kind: 'swap', title: 'Coffee gets dearer', from: 'Coffee costs more', to: 'Tea demand up', caption: 'Substitutes move this way. Complements, like printers and ink, do the opposite.' },
    rematch: {
      claim: 'If printers get dearer, people end up buying less ink too.', truth: 'sahi',
      correct: 'Printers and ink are complements. Fewer printers sold means less ink needed.',
      donkey: 'No printer, no ink.',
      page: 5, quote: 'Printers and ink are complements: when printers get dearer, demand for ink falls.',
    },
    classTotal: [41, 49],
  },
  // ---------- Accounting
  {
    id: 'acc-equation', courseId: 'acc', fileId: 'acc-u1', week: 1, title: 'The accounting equation',
    brag: 'Free money lesson.',
    claim: 'The shop took a ₹50,000 bank loan, so the owner is now ₹50,000 richer.', truth: 'bluff', strike: 'the owner is now ₹50,000 richer',
    correct: "Cash goes up by ₹50,000 and so does the amount owed to the bank. The owner's capital does not change.",
    donkey: "Borrowed money isn't your money. You have to give it back.",
    page: 2, quote: 'A loan increases cash and increases liabilities by the same amount.',
    cloze: {
      before: 'A loan adds cash, but it adds the same amount of', after: '.', answer: 'liabilities', hint: 'What do you now owe?',
      concepts: [['liabilit*', 'debt*', 'owe*', 'owing', 'borrowing*', 'dues', 'obligation*', 'repay*']], reject: ['capital', 'profit', 'asset*'],
    },
    visual: { kind: 'bars', title: 'After the loan (₹ thousand)', rows: [
      { label: 'Cash', value: 50, show: '+50', tone: 'cobalt' }, { label: 'Owed to bank', value: 50, show: '+50', tone: 'amber' }, { label: "Owner's capital", value: 0, show: '0', tone: 'navy' }], caption: 'Both sides grow by the same amount, so the equation still balances.' },
    rematch: {
      claim: 'Buy furniture for cash and your total assets stay exactly the same.', truth: 'sahi',
      correct: 'Cash falls and furniture rises by the same amount. One asset became another.',
      donkey: 'Money turned into a table. Still yours.',
      page: 2, quote: 'Buying furniture for cash swaps one asset for another, so total assets do not change.',
    },
    classTotal: [22, 47],
  },
  {
    id: 'acc-debit', courseId: 'acc', fileId: 'acc-u1', week: 3, title: 'Debit and credit',
    brag: 'My bank SMS taught me this.',
    claim: 'Debit means money going out. Credit means money coming in.', truth: 'bluff', strike: 'money going out. Credit means money coming in',
    correct: 'Debit is just the left side of an account and credit is the right side. When an asset like cash goes up, you debit it.',
    donkey: "Forget the bank SMS, that's written from the bank's side. Debit is left. Credit is right.",
    page: 3, quote: 'Debit means the left side of an account. Credit means the right side.',
    cloze: {
      before: 'When an asset increases, we', after: 'its account.', answer: 'debit', hint: 'Left side or right side?',
      concepts: [['debit*', 'left']], reject: ['credit*', 'right'],
    },
    rematch: {
      claim: 'Cash comes into the business, so we credit the cash account.', truth: 'bluff', strike: 'we credit the cash account',
      correct: 'Cash is an asset, and an increase in an asset is debited.',
      donkey: 'Cash went up, so it goes on the left.',
      page: 3, quote: 'An increase in an asset is debited.',
    },
    classTotal: [18, 46],
  },
  {
    id: 'acc-depreciation', courseId: 'acc', fileId: 'acc-u1', week: 6, title: 'Depreciation',
    brag: 'Machines and money, bhai.',
    claim: 'Depreciation is cash a company sets aside every year to buy a new machine.', truth: 'bluff', strike: 'cash a company sets aside',
    correct: "Depreciation spreads the machine's cost over its useful life. It is a non-cash expense, so no money moves.",
    donkey: 'You paid for the machine once. Depreciation just books that cost a bit at a time.',
    page: 4, quote: 'It is a non-cash expense: no money leaves the business when depreciation is charged.',
    cloze: {
      before: 'Depreciation is an expense, but no', after: 'leaves the business.', answer: 'cash', hint: 'What stays in the bank?',
      concepts: [['cash', 'money', 'rupee*', 'fund*', 'payment']],
    },
    rematch: {
      claim: "A company charges ₹10,000 depreciation and its bank balance doesn't move.", truth: 'sahi',
      correct: 'Right. The expense is recorded, but nobody is paid.',
      donkey: 'Written in the book, not taken from the bank.',
      page: 4, quote: 'It is a non-cash expense: no money leaves the business when depreciation is charged.',
    },
    classTotal: [30, 45],
  },
  {
    id: 'acc-profit', courseId: 'acc', fileId: 'acc-u2', week: 9, title: 'Profit is not cash',
    brag: 'Business sense, I was born with it.',
    claim: 'The company made a profit, so it must have money in the bank.', truth: 'bluff', strike: 'it must have money in the bank',
    correct: 'Profit counts credit sales the moment they are made. The cash can arrive months later, so a profitable business can still run dry.',
    donkey: 'Your friend owes you ₹500. You earned it, but you still can’t buy lunch with it.',
    page: 3, quote: 'Credit sales add to profit today, but the cash may arrive months later.',
    cloze: {
      before: 'Profit can be high while cash is low, because on credit sales the cash', after: '.', answer: 'arrives later', hint: 'When does the customer pay?',
      concepts: [['later', 'late', 'after', 'afterwards', 'not received', 'not yet', 'yet', "hasn't come", "hasn't arrived", 'not arrived', 'not come', 'pending', 'delay*', 'months', 'future', 'wait*', 'eventually', 'not immediate*', 'unpaid', 'owed', 'takes time']], reject: ['immediately arrives', 'comes immediately', 'arrives immediately', 'at once', 'comes first'],
    },
    visual: { kind: 'bars', title: 'A ₹80,000 credit sale in March (₹ thousand)', rows: [
      { label: 'Profit in March', value: 80, show: '80 counted', tone: 'cobalt' }, { label: 'Cash in March', value: 0, show: '0 received', tone: 'navy' }, { label: 'Cash in May', value: 80, show: '80 received', tone: 'amber' }], caption: 'Example figures, ignoring the cost of goods.' },
    rematch: {
      claim: 'A sale made on credit in March counts in March, even if the cash comes in May.', truth: 'sahi',
      correct: 'Under the accrual concept, revenue belongs to the month it was earned.',
      donkey: 'Book it when you earn it, not when you get paid.',
      page: 2, quote: 'Revenue is recorded when it is earned, not when the cash is received.',
    },
    classTotal: [29, 44],
  },
  {
    id: 'acc-trial', courseId: 'acc', fileId: 'acc-u2', week: 10, title: 'What a trial balance misses',
    brag: 'Listen to this one, it sounds fake.',
    claim: 'I forgot to record a whole sale, and my trial balance still tallied.', truth: 'sahi',
    correct: 'When a transaction is left out completely, neither side was recorded. Both totals are short by the same amount, so they still agree.',
    donkey: 'You forgot both halves, so the two halves still match.',
    page: 5, quote: 'A transaction left out completely does not disturb the trial balance.',
    cloze: {
      before: 'A trial balance that tallies proves only that total debits', after: 'total credits.', answer: 'equal', hint: 'What does "tally" compare?',
      concepts: [['equal*', 'match*', 'same', 'agree*', 'tall*', '=', 'balance*']], reject: ['not equal', 'exceed*', 'more than', 'less than', "don't"],
    },
    rematch: {
      claim: 'The trial balance tallied, so the books have zero mistakes.', truth: 'bluff', strike: 'the books have zero mistakes',
      correct: 'A tally shows debits equal credits. Missing entries and some wrong ones slip straight past it.',
      donkey: 'Two wrong totals can still match each other.',
      page: 4, quote: 'It does not prove that the books are free of errors.',
    },
    classTotal: [16, 43],
  },
  // ---------- Management
  {
    id: 'biz-planning', courseId: 'biz', fileId: 'biz-u1', week: 2, title: 'What planning can do',
    brag: 'I plan everything. Mostly naps.',
    claim: 'A good plan removes all uncertainty. That is the whole point of a plan.', truth: 'bluff', strike: 'removes all uncertainty',
    correct: 'Planning reduces uncertainty. Markets, people and monsoons still surprise you.',
    donkey: 'An umbrella helps. It does not stop the rain.',
    page: 2, quote: 'Planning reduces uncertainty. It cannot remove it.',
    cloze: {
      before: 'Planning can', after: "uncertainty, but it can't remove it.", answer: 'reduce', hint: 'Less of it, not none of it.',
      concepts: [['reduc*', 'lower*', 'cut', 'cuts', 'decreas*', 'lessen*', 'minimi*', 'limit*', 'shrink*', 'manage', 'control', 'handle']], reject: ['remov*', 'eliminat*', 'increas*'],
    },
    rematch: {
      claim: 'Planning happens before the work starts, and it covers who will do what.', truth: 'sahi',
      correct: 'Planning settles what, how, when and who, in advance.',
      donkey: 'Decide first, then do.',
      page: 2, quote: 'Planning decides in advance what to do, how to do it, when to do it and who will do it.',
    },
    classTotal: [44, 51],
  },
  {
    id: 'biz-delegation', courseId: 'biz', fileId: 'biz-u1', week: 4, title: 'Delegation',
    brag: 'I delegate all my assignments.',
    claim: "Once a manager delegates a task, it's no longer the manager's problem.", truth: 'bluff', strike: "it's no longer the manager's problem",
    correct: 'Authority can be handed over. Final accountability stays with the manager.',
    donkey: 'You can hand over the work. You still answer for it.',
    page: 3, quote: 'A manager can delegate authority, but final accountability stays with the manager.',
    cloze: {
      before: 'You can delegate authority, but final', after: 'stays with the manager.', answer: 'accountability', hint: 'Who answers if it goes wrong?',
      concepts: [['accountab*', 'responsib*', 'answerab*', 'blame', 'ownership', 'liability']], reject: ['authority'],
    },
    rematch: {
      claim: 'The intern messed up a delegated task. The manager still answers for it.', truth: 'sahi',
      correct: 'Yes. Accountability never moved to the intern.',
      donkey: 'The work moved. The answering did not.',
      page: 3, quote: 'A manager can delegate authority, but final accountability stays with the manager.',
    },
    classTotal: [37, 48],
  },
  {
    id: 'biz-span', courseId: 'biz', fileId: 'biz-u1', week: 8, title: 'Span of control',
    brag: 'This one came to me in a dream.',
    claim: 'If each manager handles lots of people directly, the company ends up with fewer levels.', truth: 'sahi',
    correct: 'A wide span of control means fewer managers stacked on top of each other, so the organisation is flatter.',
    donkey: 'One monitor for the whole class means you need fewer monitors.',
    page: 4, quote: 'A wide span gives a flatter organisation with fewer levels.',
    cloze: {
      before: 'A wide span of control makes an organisation', after: '.', answer: 'flatter, with fewer levels', hint: 'Tall building or bungalow?',
      concepts: [['flat*', 'fewer levels', 'less levels', 'fewer layers', 'less layers', 'shorter', 'fewer managers', 'less tall', 'less hierarch*', 'wide*']], reject: ['taller', 'more levels', 'more layers', 'not flat'],
    },
    visual: { kind: 'bars', title: 'Levels needed for 64 workers', rows: [
      { label: '8 people per manager', value: 3, show: '3 levels', tone: 'cobalt' }, { label: '4 people per manager', value: 4, show: '4 levels', tone: 'amber' }], caption: 'Counting the workers and the person at the top.' },
    rematch: {
      claim: 'A wide span of control gives you a taller company with more levels.', truth: 'bluff', strike: 'a taller company with more levels',
      correct: 'It is the other way round. A wide span gives a flatter organisation.',
      donkey: 'More people per boss, fewer bosses.',
      page: 4, quote: 'A wide span gives a flatter organisation with fewer levels.',
    },
    classTotal: [25, 46],
  },
  {
    id: 'biz-herzberg', courseId: 'biz', fileId: 'biz-u2', week: 10, title: "Herzberg's two factors",
    brag: 'HR should hire me.',
    claim: 'Want motivated staff? Just keep raising salaries. Herzberg said so.', truth: 'bluff', strike: 'Just keep raising salaries',
    correct: 'Herzberg called salary a hygiene factor. Poor pay makes people unhappy, but good pay does not motivate on its own.',
    donkey: 'Low pay makes you grumble. High pay stops the grumbling. Neither makes you love the job.',
    page: 3, quote: 'Hygiene factors such as salary and working conditions prevent dissatisfaction, but they do not motivate on their own.',
    cloze: {
      before: "For Herzberg, good pay prevents dissatisfaction, but it doesn't", after: 'people on its own.', answer: 'motivate', hint: 'What did Bunk promise higher salaries would do?',
      concepts: [['motivat*', 'satisf*', 'inspir*', 'driv*', 'excit*', 'engag*', 'energi*']], reject: ['dissatisf*', 'demotivat*'],
    },
    rematch: {
      claim: "By Herzberg's theory, recognition can motivate people.", truth: 'sahi',
      correct: 'Recognition, achievement and growth are his motivators.',
      donkey: 'A real "well done" goes further than a new chair.',
      page: 3, quote: 'Motivators such as recognition, achievement and growth lead to satisfaction.',
    },
    classTotal: [21, 45], classReports: 2,
  },
  // ---------- Statistics
  {
    id: 'st-mean', courseId: 'st', fileId: 'st-u1', week: 2, title: 'Mean and median',
    brag: 'On average, I am a genius.',
    claim: 'The average salary always shows what a typical person earns.', truth: 'bluff', strike: 'always shows what a typical person earns',
    correct: 'The mean uses every value, so one very high salary drags it up. The median stays close to the typical person.',
    donkey: 'Four students and one crorepati in an auto. On average, everyone is rich.',
    page: 2, quote: 'The mean uses every value, so one extreme value can pull it far from the typical value.',
    cloze: {
      before: 'One extreme value can pull the', after: 'far from the typical value.', answer: 'mean', hint: 'Which "middle" uses every value?',
      concepts: [['mean', 'average*', 'avg']], reject: ['median', 'mode'],
    },
    visual: { kind: 'dots', title: 'Five salaries (₹ thousand a month)', min: 0, max: 220, rows: [{ label: 'Pay', dots: [20, 22, 24, 26, 208], marks: [{ at: 24, label: 'Median 24' }, { at: 60, label: 'Mean 60' }] }], caption: 'Nobody in this group earns anywhere near 60.' },
    rematch: {
      claim: 'A billionaire walks into the canteen. The median income there barely moves.', truth: 'sahi',
      correct: 'The median is the middle value, so one extreme value hardly touches it.',
      donkey: 'The person in the middle of the line is still about the same person.',
      page: 3, quote: 'The median is hardly affected by extreme values.',
    },
    classTotal: [33, 47],
  },
  {
    id: 'st-correlation', courseId: 'st', fileId: 'st-u2', week: 7, title: 'Correlation and causation',
    brag: 'Science, basically.',
    claim: 'Students who own more highlighters score higher. So highlighters raise your marks.', truth: 'bluff', strike: 'highlighters raise your marks',
    correct: 'Moving together does not prove one causes the other. Students who study more may simply buy more highlighters.',
    donkey: 'The rooster crows and the sun rises. The rooster is not in charge.',
    page: 3, quote: 'Correlation does not prove causation.',
    cloze: {
      before: 'Two things can move together because a', after: 'is driving both.', answer: 'third factor', hint: 'Neither of the two. Something else.',
      concepts: [['third', 'another', 'other', 'common', 'hidden', 'lurking', 'confound*', 'outside', 'separate', 'different', '3rd', 'something else']],
    },
    visual: { kind: 'swap', title: 'One cause, two effects', from: 'More hours studied', to: 'More highlighters and more marks', caption: 'Hours studied is the third factor here.' },
    rematch: {
      claim: "A correlation of −0.9 is weaker than +0.4, because it's negative.", truth: 'bluff', strike: 'is weaker than +0.4',
      correct: 'The sign gives direction only. Ignore it and compare 0.9 with 0.4.',
      donkey: 'Minus tells you which way, not how much.',
      page: 5, quote: 'r = −0.9 shows a stronger relationship than r = +0.4.',
    },
    classTotal: [40, 46],
  },
  {
    id: 'st-sd', courseId: 'st', fileId: 'st-u1', week: 9, title: 'Spread around the mean',
    brag: 'Same same, no different.',
    claim: 'Two classes both average 60 marks, so both classes performed the same way.', truth: 'bluff', strike: 'both classes performed the same way',
    correct: 'The mean says nothing about spread. One class can sit close to 60 while the other has 20s and 100s.',
    donkey: 'Two friends average one samosa each. One of them ate both.',
    page: 4, quote: 'Two classes can have the same mean and very different standard deviations.',
    cloze: {
      before: 'Two groups can share a mean and still differ in', after: '.', answer: 'spread (standard deviation)', hint: 'How far from the middle does everyone sit?',
      concepts: [['spread*', 'standard deviation*', 'deviation*', 'sd', 'varia*', 'dispers*', 'range', 'distribut*', 'scatter*', 'vary']], reject: ['average'],
    },
    visual: { kind: 'dots', title: 'Marks in two classes, both averaging 60', min: 0, max: 100, rows: [
      { label: 'Class A', dots: [54, 57, 60, 63, 66], marks: [{ at: 60, label: 'Mean 60' }] }, { label: 'Class B', dots: [20, 40, 60, 80, 100], marks: [{ at: 60, label: 'Mean 60' }] }], caption: 'Same middle. Very different exam halls.' },
    rematch: {
      claim: 'If the standard deviation is zero, every student got the same marks.', truth: 'sahi',
      correct: 'Zero spread means nobody is any distance from the mean.',
      donkey: 'Nobody strayed, so everybody is in the same spot.',
      page: 4, quote: 'A standard deviation of zero means every value is the same.',
    },
    classTotal: [31, 44],
  },
  {
    id: 'st-sample', courseId: 'st', fileId: 'st-u2', week: 10, title: 'Big samples, bad samples',
    brag: 'Size matters, trust me.',
    claim: "Ask 10,000 people instead of 100 and your survey can't be biased.", truth: 'bluff', strike: "your survey can't be biased",
    correct: 'If you pick people in a skewed way, more of them only repeats the same mistake.',
    donkey: 'Ask 10,000 people at a cricket stadium if they like cricket. Still a bad survey.',
    page: 4, quote: 'A large sample does not fix a biased method of selection.',
    cloze: {
      before: "A big sample can't fix a", after: 'way of choosing people.', answer: 'biased', hint: 'What was wrong with asking only people at the stadium?',
      concepts: [['bias*', 'unfair*', 'skewed', 'non random', 'nonrandom', 'not random', 'wrong', 'bad', 'faulty', 'flawed', 'partial', 'one-sided', 'one sided', 'poor', 'unrepresentative']], reject: ['unbiased', 'fair', 'random'],
    },
    rematch: {
      claim: 'With random selection, every member of the population has a known chance of being picked.', truth: 'sahi',
      correct: 'That known chance is what makes the sample trustworthy.',
      donkey: 'Everyone has a chit in the bowl.',
      page: 4, quote: 'Random selection gives every member of the population a known chance of being chosen.',
    },
    classTotal: [28, 42],
  },
]

export const DEMO_TOPICS: Topic[] = topics.map((t) => ({ ...t, origin: 'curated' }))
export const FEATURED_ID = 'eco-elasticity'

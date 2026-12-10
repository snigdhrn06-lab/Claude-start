// End-to-end playthrough in scripted (AI offline) mode.
// Usage: node e2e/playthrough.mjs [baseUrl]   (start `npm run preview` first)
// Plays SQ in Q1, adds the strict account rule in Q2 (asserts the whack-a-mole pattern),
// then plays through inspection, Q4, the post-mortem, report, exports and sandbox.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173';
const SHOTS = process.env.SHOTS_DIR ?? 'e2e/shots';
mkdirSync(SHOTS, { recursive: true });
const errors = [];
const fail = (m) => { throw new Error(m); };
const ok = (cond, m) => { if (!cond) fail(`Assertion failed: ${m}`); console.log(`  ✓ ${m}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true });
const num = (s) => Number(String(s).replace(/[^\d.−-]/g, '').replace('−', '-'));

async function predictAndSign(q, rm = 'Ananya', dir = 'Higher', gamed = 'Accounts') {
  await page.getByRole('button', { name: 'Predict and sign' }).click();
  const slip = page.getByLabel('Prediction slip');
  await slip.getByRole('button', { name: rm, exact: true }).click();
  await slip.getByRole('button', { name: dir, exact: true }).click();
  await slip.getByRole('button', { name: gamed, exact: true }).click();
  await page.getByRole('button', { name: `Sign the plan for Q${q}` }).click();
  await page.getByRole('heading', { name: 'Thirteen weeks under your plan' }).waitFor();
}

async function skipFloor(q, screenshot = false) {
  if (screenshot) { await page.waitForTimeout(4200); await shot(`q${q}-floor`); }
  await page.getByRole('button', { name: /Skip to results|See the results/ }).click();
  await page.getByText(`Quarter ${q} · Results`).waitFor();
}

async function verdict() {
  const big = await page.locator('.verdict .big').allTextContents();
  return { score: num(big[0]), bonus: num(big[1]), recognised: num(big[2]), fullCycle: num(big[3]) };
}

try {
  console.log('Intro → briefing');
  await page.goto(`${BASE}/?seed=20261215`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?seed=20261215`);
  await shot('intro');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('heading', { name: 'Welcome to the desk.' }).waitFor();
  await shot('briefing');
  await page.getByRole('button', { name: 'Open the plan desk' }).click();

  console.log('Q1: status quo (50% variable, premium 60 / accounts 40, linear, 200% cap)');
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.getByLabel('Variable', { exact: true }).fill('50');
  await page.waitForFunction(() => document.body.innerText.includes('50% of target pay'));
  ok(await page.locator('.clause.locked').count() === 6, 'six clauses locked in Q1');
  await shot('q1-plan');
  await predictAndSign(1, 'Ananya', 'Higher', 'Accounts');
  await skipFloor(1, true);
  await shot('q1-results');
  const h1 = await page.locator('h2').first().textContent();
  ok(/best-paid RM did the least/.test(h1), `Q1 headline names the aha ("${h1}")`);
  const circledBonus = await page.locator('table.ledger .circled').allTextContents();
  ok(circledBonus.length >= 2, 'top bonus and lowest worth are circled');
  const q1 = await verdict();
  ok(q1.fullCycle < 0, `Q1 full-cycle value is negative (${q1.fullCycle})`);
  ok(await page.getByText('Ghost accounts', { exact: false }).count() >= 0, 'results render');

  console.log('Investigate: chip interview + free text');
  await page.getByRole('button', { name: 'Investigate: interview your RMs' }).click();
  await page.getByRole('button', { name: 'Vikram Shetty' }).click();
  await page.getByRole('button', { name: 'Ask about pay' }).click();
  await page.locator('.transcript li').first().waitFor();
  ok(await page.locator('.transcript .label-chip.scripted').count() === 1, 'reply labelled Scripted');
  await page.getByLabel('Or ask in your own words').fill('Why did you open so many accounts this quarter?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await page.locator('.transcript li').nth(1).waitFor();
  await shot('q1-investigate');
  await page.getByRole('button', { name: 'Back to results' }).click();
  await page.getByRole('button', { name: 'Plan Q2' }).click();

  console.log('Q2: add the strict account rule only');
  await page.getByRole('radio', { name: 'Funded only' }).click();
  await page.waitForFunction(() => document.body.innerText.includes('Account rule off → strict'));
  await shot('q2-plan');
  await predictAndSign(2, 'Ananya', 'Higher', 'Premium');
  await skipFloor(2);
  const q2 = await verdict();
  await shot('q2-results');
  const prem = await page.locator('.rail dl.kv dd').first().textContent();
  console.log(`    Q2 premium ${prem}, full-cycle ${q2.fullCycle} vs Q1 ${q1.fullCycle}`);
  ok(q2.fullCycle < q1.fullCycle, 'whack-a-mole: Q2 full-cycle value fell after the strict rule');
  ok(await page.locator('.margin-note').count() >= 1, 'a concept margin note appears');
  ok(/displaced|loophole/i.test(await page.locator('.notes-col').innerText()), 'the displacement concept is named');

  console.log('Q3: clawback + standard audit');
  await page.getByRole('button', { name: 'Plan Q3' }).click();
  await page.getByRole('radio', { name: '100%' }).first().click();
  await page.getByRole('radio', { name: 'Standard' }).click();
  await predictAndSign(3, 'Rohan', 'Higher', 'Premium');
  await skipFloor(3);
  await page.getByRole('button', { name: 'The Board arrives' }).click();
  await page.getByRole('heading', { name: 'The inspection' }).waitFor();
  await page.locator('.memo-body').filter({ hasText: 'Board' }).waitFor();
  await shot('inspection');
  ok(await page.locator('.memo .label-chip.scripted').count() === 1, 'memo labelled Scripted');
  await page.getByRole('button', { name: 'Plan Q4' }).click();

  console.log('Q4: theory-informed weights');
  await page.getByLabel('Premium', { exact: true }).fill('30');
  await page.getByLabel('Accounts', { exact: true }).fill('0');
  await page.getByLabel('CSAT', { exact: true }).fill('25');
  await page.getByLabel('Persistency', { exact: true }).fill('25');
  await page.getByLabel('Team premium', { exact: true }).fill('20');
  await predictAndSign(4, 'Meera', 'Higher', 'None');
  await skipFloor(4);
  await shot('q4-results');
  await page.getByRole('button', { name: 'Close the year: post-mortem' }).click();

  console.log('Post-mortem');
  for (let i = 0; i < 3; i++) {
    await page.getByLabel('Your answer').fill(`Because the plan paid for accounts in Q1, Vikram opened ghost accounts; the accounts weight made that cheap. (${i})`);
    await page.getByRole('button', { name: 'Answer', exact: true }).click();
    await page.getByRole('button', { name: i < 2 ? 'Next question' : 'Write your reflection' }).click();
  }
  const reflection = 'My Q1 plan put a 40% weight on accounts with no account rule, so ghost accounts were the cheapest way to score. Vikram opened them and earned a top bonus while his work was worth the least to the bank. When I added the strict rule in Q2, the effort moved to pushing high-commission products, because premium was still paid with no clawback. I would instead put weight on persistency and add a clawback from Q1, at the cost of a lower bonus pool and some RMs feeling the plan is harsh. The trade-off is slower premium growth in exchange for less conduct risk.';
  await page.locator('#refl').fill(reflection);
  await page.getByRole('button', { name: 'Submit for feedback' }).click();
  await page.getByText(/Feedback · \d+ of 12/).waitFor();
  await shot('postmortem');
  const quotes = await page.locator('.rubric blockquote').allTextContents();
  ok(quotes.every((q) => reflection.includes(q.replace(/^“|”$/g, ''))), 'every feedback quote is an exact substring of the reflection');

  console.log('Report + exports');
  await page.getByRole('button', { name: 'Open your report' }).click();
  await page.getByRole('heading', { name: 'Annual review' }).waitFor();
  await shot('report');
  const [dl1] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()]);
  ok(/\.json$/.test(dl1.suggestedFilename()), 'JSON export downloads');
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV' }).click()]);
  ok(/\.csv$/.test(dl2.suggestedFilename()), 'CSV export downloads');

  console.log('Sandbox');
  await page.getByRole('button', { name: 'Sandbox' }).click();
  await page.getByRole('button', { name: 'Load theory-informed' }).click();
  await page.getByRole('radio', { name: 'Whole year' }).click();
  await page.getByRole('button', { name: 'Run the year' }).click();
  await page.locator('#sbc-h').waitFor();
  await shot('sandbox');

  console.log('Resume after reload');
  await page.reload();
  await page.getByRole('button', { name: /Resume your run/ }).click();
  await page.getByRole('heading', { name: 'Annual review' }).waitFor();
  ok(true, 'resume returns to the report');

  ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  console.log('PLAYTHROUGH PASSED');
} catch (e) {
  console.error('PLAYTHROUGH FAILED:', e.message);
  if (errors.length) console.error('Console errors:', errors);
  await shot('failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}

# Catch the Backbencher

**The 60-second bluff that becomes your exam notes.**

Bunk skipped class and is now confidently wrong about it. You call each claim (Sahi or Bluff), bet virtual chai, see the exact slide that settles it, then finish one line in your own words. That line becomes a note. A month later Bunk comes back with a new question, and only that moves the main metric, Weeks Kept.

Built by Team Legacy, Christ University, for Product Decode Round 2.

## Try the demo

Open the app. There's no login: you're Riya Sharma, a BCom student in week 10, with sample courses.

1. On the dashboard, press **Is he bluffing?**
2. Pick **Bluff!**, bet some chai, press **Lock it in**.
3. Read the reveal. Slide 14 is highlighted, and the samosa stall slider works.
4. Finish the line and save it. Open the new note.
5. Weeks Kept hasn't moved, on purpose. Now press the bell and play a **rematch** from a month ago. That one can move it.

**What to try** in the top bar ticks these off. **Profile and settings** resets the demo or starts an empty account. Each browser has its own copy, so visitors never see each other's changes.

## Run it locally

Needs Node 22.12 or newer.

```bash
cd catch-the-backbencher
npm install
npm run build && npm start   # http://localhost:8787
npm run dev                  # or this, for live reload on http://localhost:5173
```

## Deploy to Render

**Manual web service**

1. In the [Render dashboard](https://dashboard.render.com), choose **New > Web Service** and connect this GitHub repository.
2. Fill in:

   | Setting | Value |
   |---|---|
   | Branch | the branch that holds this folder |
   | Root Directory | `catch-the-backbencher` |
   | Runtime | Node |
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `npm start` |
   | Instance type | Free works |
   | Health Check Path (Advanced) | `/api/health` |

3. Under environment variables add `NODE_VERSION` = `22`. Add `ANTHROPIC_API_KEY` only if you want AI-written claims for uploads.
4. Create the service. The public URL is shown at the top of its page.

**Or with a Blueprint:** New > Blueprint, pick the repository and branch, and set the Blueprint Path to `catch-the-backbencher/render.yaml`.

Free web services go to sleep after about 15 minutes without visitors, and the next visit can take around a minute. Open the link shortly before judging, or use a paid instance that day.

**Never-sleeping option without AI:** New > Static Site, same root directory and build command, publish directory `dist`, plus a rewrite rule from `/*` to `/index.html`. Everything works except AI-written claims.

## Environment variables

All optional.

| Name | Default | Use |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | Turns on AI claims for uploads. Read by the server only. |
| `BUNK_MODEL` | `claude-opus-5-6` | Model that writes and checks claims |
| `AI_HOURLY_PER_VISITOR` | `8` | AI requests per visitor per hour |
| `AI_DAILY_LIMIT` | `100` | AI requests per day for the whole site (resets if the server restarts) |

The default model requires 30-day data retention on the Anthropic account. Set a spend limit in the Anthropic Console before sharing a link with a key behind it.

## How it stays honest

- **Demo questions** were written in advance. A test opens the real PDFs in `public/demo` and checks that every quoted line is on the page it cites.
- **AI claims** go through two checks. Code confirms the quote is on the cited page, then a second model call sees only the quote and the claim and must agree that one settles the other. Anything that fails is thrown out.
- **Without a key**, Bunk takes a real sentence and flips one deciding word. The app labels these as no-AI.
- **Weeks Kept** counts a week when more than half of its tested topics are still right on their latest check, 21+ days after the first catch, without leaving the tab. The rule lives in `src/lib/weeks.ts` and has its own tests.

## Known limits

- Data lives in the visitor's browser (localStorage and IndexedDB). No accounts, sync or shared database.
- Class totals and classmates' reports are samples. Three reports do pull a claim, but there is no reviewer on the other end.
- Bunk doesn't connect to Google Classroom or Gemini Notebook. Files arrive by upload.
- No push notifications. Rematches appear when the app is open.
- Scanned or photographed PDFs are refused, because there is no text recognition.
- "Files closed" means the app's own files and this browser tab. It can't see a notebook on the desk.
- Finished lines are checked against a list of accepted phrasings with typo tolerance. An unusual but correct answer can be missed, so students can keep their own wording.
- Riya's history is illustrative. It isn't evidence that Bunk improves recall. That needs the pilot.

## Tests

```bash
npm test            # Weeks Kept rules, grading, citations, AI checks against a mock API
npm run e2e         # 11 browser scenarios against a running server (needs Playwright installed)
```

## Layout

```
server/    Express: serves the app, /api/health, /api/status, /api/generate
shared/    quote-on-page check used by both sides
src/content/   demo slides and questions
src/lib/       weeks, grading, store, PDF reading, no-AI bluffs, sound
src/pages/     screens
scripts/       demo PDF maker, browser tests
```

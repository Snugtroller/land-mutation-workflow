# Land Mutation Desk

A workflow application that helps village and taluk-level revenue officers process **land record mutation requests** (changing the owner on a land record after a sale, inheritance, partition or gift) step by step, with AI assistance at each step and a human always making the final decision.

- **Live app:** `<ADD LIVE URL>`
- **Demo logins** (password for all: `demo1234`)

| Role                    | Email               | Step they own         |
| ----------------------- | ------------------- | --------------------- |
| Village Accountant (VA) | `va@demo.in`        | 1. Intake check       |
| Revenue Inspector (RI)  | `ri@demo.in`        | 2. Field verification |
| Tahsildar               | `tahsildar@demo.in` | 3. Decision           |

- **Video walkthrough (optional):** `<ADD LINK>`

---

## 1. The problem and who it affects

When a farmer buys land, inherits it, or partitions it within the family, the land record (RTC / Pahani) must be changed to show the new owner. This process is called **mutation**. Until it is done, the new owner often cannot get a crop loan, sell the land, or claim subsidies and crop insurance in their own name.

On the ground, the work is slow and error-prone:

- Files move between officers on paper or through systems that do not tell a worker which file to open first.
- Many applications are **returned late** for avoidable reasons: a missing document, a name spelt differently on the deed and the record, an extent that does not match, a co-owner who was never notified.
- A late return means the farmer waits again, and the officer who finds the problem has already spent time on the file.

**Who it affects:** farmers and landowners (delays, repeated visits), and village accountants, revenue inspectors and tahsildars (heavy file volume, repeated checking, no clear view of what is urgent).

> **Note on accuracy:** the three-step flow and the roles below are a simplified model of the mutation process, built for this assignment. Exact roles, timelines and forms differ by state and by how the Bhoomi / Nada Kacheri system is configured. The 30-day deadline used in this app is an assumption and is set in one place in the seed script.
> `<ADD: what you verified and with whom, if you spoke to anyone or checked the Karnataka Land Revenue Act rules>`

---

## 2. What the application does

A worker signs in and sees only the queue for **their** step. They open a file, review it with AI help, record their work, and then forward, return, approve or reject it. Every action is saved in a history trail.

### The workflow

```
Submitted -> 1. Intake check -> 2. Field verification -> 3. Decision -> Approved / Rejected
   (VA)             (RI)               (Tahsildar)
             <---- Return (with reason) goes back one step ---->
```

| Step                  | Role               | The worker does                                                                                 | AI helps with                                                                                                |
| --------------------- | ------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1. Intake check       | Village Accountant | Checks that the documents are complete and the details agree, then forwards or returns the file | Extracts key facts from the documents and flags mismatches (names, survey number, extent, missing documents) |
| 2. Field verification | Revenue Inspector  | Records possession, notice to co-owners and neighbours, and site remarks                        | Prepares a verification checklist for this specific file and drafts a notice to co-owners                    |
| 3. Decision           | Tahsildar          | Approves, rejects or returns the application                                                    | Summarises the whole file, lists red flags, and drafts the order or the return reason                        |

### Main screens

1. **Login** with three demo roles.
2. **Dashboard**: counts of what is in the worker's queue, overdue and returned, and a table sorted so that the files needing attention first are at the top. Each row shows _why_ it needs attention (for example "Overdue by 5 days" or "Returned for rework").
3. **Application detail**: applicant and land details, documents, a stepper showing the three steps, the current step's form, and the AI assistance panel.
4. **History**: a timeline of who did what and when, which AI suggestion was shown, and whether the worker accepted, edited or dismissed it.

### Rules the system enforces

- A worker can only act on files in their own step.
- A file cannot skip a step. Transitions are checked in one function.
- Approve, reject and return all need a worker to click the button. Reject and return need a written reason.
- The history log is append-only: rows are only ever created, never edited or deleted.

---

## 3. Where AI helps and why

AI is used where the work is reading and comparing text, which is slow and tiring for people and easy to get wrong when files pile up. It is **not** used to decide anything.

| Where        | What the AI does                                                                                                                 | Why it genuinely helps                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Intake       | Reads the application and document text, pulls out names, survey number and extent, and flags where they disagree                | Most returns are caused by small mismatches that are easy to miss. Catching them at step 1 avoids a return at step 3. |
| Verification | Builds a file-specific checklist (for example "two co-owners have not signed, confirm they were notified") and drafts the notice | Saves the RI from writing the same notice repeatedly and points the site visit at the real risks in this file.        |
| Decision     | Summarises the file and its history, lists red flags with a short "why flagged" line, and drafts the order or return reason      | The Tahsildar sees many files a day. A short, checkable summary speeds up review without replacing it.                |

### How AI is kept safe

- **Suggestions are drafts.** Nothing is written to the application until the worker accepts it or edits it.
- **The worker always decides.** The AI never moves a file, approves or rejects.
- **Structured output.** The model must return JSON that matches a schema (validated with Zod). Malformed output is rejected, retried once, then the worker is told and can continue manually.
- **Every flag explains itself.** Each flag carries a one-line reason so the worker can verify it quickly instead of trusting it.
- **Everything is logged.** For each suggestion we store what was shown and whether the worker accepted, edited or dismissed it. This is also the data we use to measure impact.
- **Graceful failure.** If the AI call fails or times out, the worker sees a clear message and can carry on without it. For the demo, cached sample suggestions are available so a reviewer is not blocked by an API limit.

---

## 4. How I would measure impact, and why I think it will work

### What to measure

| Measure                                          | What it tells us                                  | How it is captured                                 |
| ------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------- |
| Median days from submission to decision          | Overall speed                                     | Timestamps in the history log                      |
| Time spent in each step                          | Where files get stuck                             | Difference between step-entry and step-exit events |
| Return / rework rate                             | Whether problems are caught earlier               | Count of `RETURNED` events per application         |
| Share of returns caused at step 3 vs step 1      | Whether the intake check is catching issues early | Step where each return was raised                  |
| AI suggestion acceptance, edit and dismiss rates | Whether the suggestions are useful and trusted    | `workerAction` on each `AiSuggestion`              |
| Reasons for dismissing a suggestion              | Where the AI is wrong or unhelpful                | Optional short reason when dismissed               |
| Worker-reported effort                           | Whether the tool actually feels easier            | A short survey in a pilot with 5 to 10 officers    |

### How I would test it

Run a small pilot at one taluk. Record the baseline for a few weeks (median days, return rate) using the same history log, then compare with the weeks after the tool is introduced. Pair the numbers with short interviews, because a faster queue that officers distrust is not a success.

### Why I think it will work

- **It targets the real cause of delay.** Many delays come from avoidable returns and from not knowing which file to open first. The priority queue and the early mismatch checks address both directly.
- **It keeps the officer in control.** AI drafts, the worker decides, and every override is logged. This builds trust and gives an honest signal about where the AI is wrong.
- **It fits how the work is already done.** The three steps follow the existing hand-offs, so there is little to relearn.
- **It is measurable from day one.** The same history log that gives the worker a clear audit trail also produces the metrics above.

_These are hypotheses to test in a pilot, not results. The app has not been tested with real officers._

---

## 5. Main technical decisions

| Decision         | Choice                                                                                          | Reason                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Framework        | Next.js (App Router) with TypeScript and Tailwind                                               | One codebase for UI and server logic, easy to deploy.                                 |
| Database         | Postgres (Neon) with Prisma                                                                     | Relational data fits the workflow. SQLite files do not persist on serverless hosting. |
| Auth             | Email and password, bcrypt hashes, signed HTTP-only session cookie (JWT via `jose`)             | Simple and sufficient for a demo, with no passwords or tokens exposed to client code. |
| Access control   | Every protected page checks the session on the server. Each role is mapped to exactly one step. | A worker cannot open or act on a step they do not own.                                |
| Workflow logic   | A single state-machine function decides which transitions are allowed                           | Steps cannot be skipped, and the rules live in one testable place.                    |
| History          | Append-only `HistoryEvent` table, written in the same transaction as the status change          | A trustworthy audit trail, with no gap between a change and its record.               |
| AI provider      | Groq (open-weight model) behind a small `lib/ai.ts` wrapper                                     | Free tier and fast responses. Changing the provider means editing one file.           |
| AI output        | Structured JSON, validated with Zod, retried once on failure                                    | Prevents malformed output reaching the UI.                                            |
| AI behaviour     | Suggestions are drafts only and nothing is auto-applied                                         | Keeps the human as the decision maker.                                                |
| Priority sorting | Overdue, then returned, then due within 5 days, then by due date                                | Gives a clear, explainable answer to "what needs attention first".                    |
| Documents        | Seeded text content, no file upload or OCR                                                      | Keeps scope small enough to finish well.                                              |
| Language         | English only, with UI text kept together so a Kannada version can be added                      | Requested scope for this version.                                                     |

---

## 6. Run it locally

### Prerequisites

- Node.js 20 or newer
- A Postgres database (a free [Neon](https://neon.tech) project works well)
- A Groq API key from [console.groq.com](https://console.groq.com)

### Steps

```bash
# 1. Clone and install
git clone <REPO URL>
cd land-mutation-workflow
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env and fill in the values below

# 3. Create the tables and load demo data
npx prisma db push
npx prisma db seed

# 4. Start the app
npm run dev
```

Open http://localhost:3000 and sign in with one of the demo accounts above.

### Environment variables

| Variable         | What it is                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`   | Postgres connection string (from Neon)                                                                                                           |
| `GROQ_API_KEY`   | API key for the AI suggestions                                                                                                                   |
| `SESSION_SECRET` | Long random string used to sign the session cookie. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

### Useful commands

| Command                          | Purpose                                              |
| -------------------------------- | ---------------------------------------------------- |
| `npm run dev`                    | Development server                                   |
| `npm run build` then `npm start` | Production build, run locally                        |
| `npx prisma studio`              | Browse the database in the browser                   |
| `npx prisma db seed`             | Reset and reload the demo data (wipes existing data) |

### Demo data

The seed creates 3 users and 15 applications across all stages. Some are deliberately imperfect so the AI has something real to catch: overdue files, a name mismatch, an extent mismatch, missing co-owner consent and a missing ID proof. One file has been returned by the Tahsildar, to exercise the return flow.

### Deploying

Deployed on Vercel with Neon. Set the same three environment variables in the Vercel project settings, and run the seed once against the production database.

---

## 7. Known limitations and next steps

- **English only.** The next step is a Kannada interface, with voice input for remarks, since many field workers are more comfortable speaking than typing.
- **No real document upload or OCR.** Documents are seeded text. A production version would read scanned documents.
- **Desktop-first.** A mobile layout for field verification is the natural next step.
- **No integration** with Bhoomi or other government systems.
- **Simplified process.** Real mutation can involve more roles, notice periods and objection handling than the three steps modelled here.
- **Impact not yet measured** with real users. See section 4 for the plan.
- **Demo-grade auth.** Real use would need proper identity, audit and password management.

---

## Tech stack

Next.js, TypeScript, Tailwind CSS, Prisma, Postgres (Neon), Zod, bcryptjs, jose, Groq API.

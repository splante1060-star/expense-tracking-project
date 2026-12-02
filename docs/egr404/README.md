# EGR404 — Pocket AI

## Building Tools with Generative AI

Pocket AI is the generative AI component being developed for **EGR404: Building Tools with Generative AI**.

The project extends **Pocket**, an existing personal finance web application, with a generative AI layer designed to help users better understand and interact with their own financial information.

> Pocket existed prior to the EGR404 project. The work documented here represents the new AI-specific development, experimentation, evaluation, and documentation completed for EGR404.

---

## Project Overview

Traditional personal finance applications are effective at displaying balances, transactions, bills, and budgets, but users still have to interpret much of that information themselves.

Pocket AI explores whether generative AI can make structured personal financial data easier to understand through natural-language interaction.

Instead of functioning as a general financial chatbot, Pocket AI will use information stored within Pocket to generate responses grounded in the user's actual financial data.

Example questions may include:

- "Where did most of my money go this month?"
- "What bills do I have coming up?"
- "Why is my checking balance lower than last month?"
- "How much have I spent on dining this month?"
- "What has changed since I last logged in?"

The goal is not for the AI model to become the source of financial truth. Pocket's database and application logic remain responsible for financial records and calculations. Generative AI is used to retrieve, interpret, summarize, and explain that information in a more natural way.

---

## Project Goals

The primary goals of Pocket AI are to:

- Integrate generative AI into an existing full-stack application.
- Allow users to ask natural-language questions about their Pocket data.
- Provide the AI with relevant structured financial information through controlled tools or functions.
- Generate responses grounded in actual Pocket data.
- Reduce hallucinated or unsupported financial information.
- Explore multi-turn interaction within a personal finance application.
- Evaluate the accuracy and reliability of AI-generated financial explanations.

---

## Current Progress — December 2, 2026

- Weeks 1–2 established the OpenAI connection, refined instructions, and added the authenticated Next.js chat with bounded multi-turn context.
- Weeks 3–4 added four authenticated, read-only financial tools. Week 4 recorded four local financial-accuracy checks, four two-account isolation checks, a signed-out HTTP 401, and a successful combined spending-and-budget retest.
- Week 5 designed the welcome-back experience and added the fifth tool, an on-demand seven-day summary. Seven local scenarios passed after two grounding corrections.
- Week 6 introduced the four-tab dashboard summary, session-aware opening and reopening, contextual chat starters, and persistent conversation history with a clear control and access-triggered retention. The final documentation records all five deliverables in the [Week 6 results](results.md#week-6--dashboard-summary-and-pocket-ai-refinement).
- Production timezone behavior and full production cross-account verification remain open.

## Architecture

Clerk authenticates the user and Pocket resolves the internal user ID on the server. The dashboard summary reads directly from the scoped Prisma summary helper. In chat, OpenAI can request up to three allowlisted tools per request. Pocket validates tool arguments, runs the user-scoped reads, and sends structured results back to OpenAI for explanation. See [architecture.md](architecture.md) for the routes and storage details.

```text
Dashboard → Clerk → Pocket summary helper → Scoped Prisma reads → Four-tab snapshot
Chat → Clerk → OpenAI tool requests → Scoped Prisma reads → Grounded explanation
```

---

## Repository Organization

The EGR404 project will remain inside the existing Pocket repository because the AI functionality depends directly on Pocket's application and financial data.

Key AI paths include:

```text
Pocket/
│
├── app/
│   ├── (main)/
│   │   └── ai/page.tsx        # Pocket AI interface at /ai
│   └── api/
│       └── ai/
│           ├── route.ts       # Authenticated chat and history
│           └── summary/route.ts # Authenticated dashboard snapshot
│
├── components/
│   └── ai/                    # Chat, summary launcher, modal, and tabs
│
├── lib/
│   └── ai/                    # Implemented financial tools and validation
│       ├── financial-tools.ts
│       ├── instructions.ts
│       ├── website-guidance.ts
│       ├── summary-tools.ts
│       └── summary-utils.ts
│
├── scripts/
│   ├── test_openai.py                  # Connection and prompt refinement test
│   ├── test-month-date-range.ts        # Month validation and date-boundary diagnostic
│   ├── test-ai-tool-validation.ts      # Runtime tool-argument validation tests
│   ├── test-ai-user-isolation.ts       # Mock identity-resolution tests
│   ├── test-ai-database-failure.ts     # Standalone database-failure simulation
│   ├── test-ai-api-failure.ts          # Simplified OpenAI-handler failure simulation
│   ├── test-ai-summary-totals.ts       # Summary aggregation assertions
│   └── test-ai-summary-integration.ts  # Database-backed checks for an empty test account
│
├── docs/
│   └── egr404/
│       ├── README.md          # EGR404 project overview
│       ├── architecture.md    # Architecture and design decisions
│       ├── evaluation.md      # Evaluation methodology
│       └── results.md         # Testing results and findings
│
└── README.md                  # Main Pocket documentation
```

Provider calls live in `app/api/ai/route.ts`. The extracted instructions and verified website workflows live alongside the financial tools in `lib/ai/`. Prisma migrations introduce per-user messages and a database-generated sequence.

---

## Current Features

### Pocket AI Assistant

Signed-in users can ask about their own Pocket records through five controlled tools:

- `get_monthly_category_spending` returns completed expense totals and counts for a month.
- `get_upcoming_bills` separates active overdue bills from upcoming bills.
- `get_budget_status` reports current-month limits, spending, and remaining amounts for configured budgets.
- `get_recent_account_activity` returns a bounded, newest-first list of completed transactions.
- `get_while_you_were_away_summary` combines seven-day activity totals and a five-transaction preview with bill and budget status.

Account balances and account-name filters are outside the current tool scope.

### While You Were Away

Signed-in users can ask “What happened while I was away?” in Pocket AI chat. Pocket reports completed transactions dated within the past seven server-local calendar days, including today, plus overdue and upcoming bills and current-month status for configured budgets. Pocket AI explains those results using the figures returned by Pocket.

The reporting window uses transaction dates regardless of when the user last signed in or when a transaction was entered. The Dashboard modal also presents the snapshot in four tabs: **Overview**, **Activity**, **Bills**, and **Budgets**. The browser attempts to open it on the first Dashboard visit for a Clerk session. Users can dismiss it or reopen it with **View Summary**. **Ask Pocket AI** opens chat, where the selected tab determines the suggested questions when there is no saved history.

### Conversation History

Successful user/assistant exchanges are saved in PostgreSQL via Prisma. Chat restores up to 100 messages in database sequence order. Up to 10 recent messages go to the model with a new question. **Clear chat** deletes saved messages for the signed-in user after confirmation. History loading prunes messages older than seven days for that user. The retention cutoff uses the server's local clock, and cleanup depends on a history request. OpenAI requests use `store: false`; Pocket's history controls apply to Pocket's own message table.

---

## Grounding and Financial Accuracy

Financial information presents an important challenge for generative AI because a convincing but incorrect answer could mislead the user.

For this reason, Pocket will remain the **source of truth**.

The AI should not independently invent:

- Account balances
- Transactions
- Bill payments
- Due dates
- Budget amounts
- Spending totals
- Other financial activity

Where possible, calculations and financial state will be determined by Pocket's existing application logic before information is provided to the AI.

The AI's primary role will be to **interpret and explain**, rather than independently determine financial facts.

---

## Evaluation

Pocket AI will be evaluated using a set of financial questions where the correct answer can be verified directly against known Pocket data.

Evaluation may examine:

- **Financial accuracy** — Does the response correctly represent the underlying Pocket data?
- **Groundedness** — Are claims supported by information actually available in Pocket?
- **Tool selection** — Does the AI request the appropriate information for the user's question?
- **Hallucination** — Does the AI invent transactions, balances, bills, or other financial information?
- **Response usefulness** — Does the generated explanation make the underlying financial information easier to understand?

Testing may compare different prompting, context, or tool-calling approaches as the project develops.

---

## Technologies and Resources

Pocket currently uses:

- Next.js
- React
- TypeScript
- Tailwind CSS
- Prisma
- PostgreSQL / Supabase
- Clerk
- Inngest
- Vercel

The EGR404 project uses the **OpenAI Responses API** and applies concepts introduced throughout the course:

- Prompt engineering
- Structured model responses
- Multi-turn interaction
- Tool/function calling
- Context management
- AI evaluation

### Technical References

The following open-source projects and documentation will be used as technical references while developing Pocket AI:

- **OpenAI Cookbook** — Examples and guides for working with the OpenAI API  
  https://github.com/openai/openai-cookbook

- **OpenAI Agents SDK for TypeScript** — Reference for tool/function calling, agents, guardrails, sessions, and tracing  
  https://github.com/openai/openai-agents-js

- **Vercel AI SDK** — Open-source TypeScript toolkit for building AI applications with Next.js and React  
  https://github.com/vercel/ai

- **Vercel AI Chatbot** — Open-source Next.js application demonstrating conversational AI, tool calling, persistence, and AI UI patterns  
  https://github.com/vercel/chatbot

- **EGR404 course materials and laboratory assignments**

These resources will serve as implementation references rather than fixed architectural requirements. Final technology and framework choices will be made as relevant techniques are explored throughout EGR404.

---

## Development Milestones

### Phase 1 — Foundation

- Define the Pocket AI architecture.
- Completed Week 1: demonstrate a local Python request to OpenAI.
- Completed Week 1: refine Pocket AI instructions using the same fixed test question.
- Completed Week 2: integrate OpenAI into Pocket's authenticated Next.js backend.
- Completed Week 2: chat interface, validation, friendly errors, request guard, and bounded multi-turn context.

### Phase 2 — Grounded Pocket Data (Weeks 3–4)

- Completed Week 3: authenticated monthly spending access through one read-only tool.
- Completed Week 3: grounded local and production conversation tests, validation, and security/failure simulations.
- Completed Week 4: three additional read-only tools, bounded multi-function calling, local financial accuracy and isolation checks, and repository documentation.
- Remaining: production isolation, service failure, and timezone verification.

### Phase 3 — Intelligent Summaries (Weeks 5–6)

- Expand supported financial questions.
- Completed Week 5: welcome-back design, read-only seven-day summary backend, and grounded chat integration with local testing.
- Completed Week 6: four-tab dashboard modal, session-aware opening and reopening, and contextual handoff to Pocket AI.

### Phase 4 — Evaluation

- Create a controlled evaluation dataset.
- Test financial accuracy and groundedness.
- Identify hallucinations and failure cases.
- Refine prompts, tools, and application behavior. See the [Week 6 evaluation](evaluation.md#week-6--end-to-end-evaluation).

### Phase 5 — Final Project

- Documented the Week 6 architecture and updated both READMEs for Deliverable 5.
- Recorded the Week 6 test evidence and implementation checkpoints.
- Complete the project report.
- Prepare the final EGR404 demonstration and presentation.

---

## Development Documentation

The following documentation tracks the current prototype and planned implementation:

- [architecture.md](architecture.md) — system architecture and design decisions
- [evaluation.md](evaluation.md) — testing and evaluation methodology
- [results.md](results.md) — experimental results, limitations, and findings

This README will also evolve throughout the semester to reflect the final implementation rather than only the original project plan.

---

## Academic Project Scope

Pocket is an ongoing personal software project and was not created specifically for EGR404.

The EGR404 contribution begins with the design and development of **Pocket AI**. AI-specific source code, Git commits, documentation, testing, and evaluation will be clearly identified so that the work completed for the course can be distinguished from Pocket's pre-existing functionality.

Pocket itself will continue to develop alongside the course project, while this documentation will specifically track the generative AI work completed for EGR404.

AI-specific commits use a scope such as `feat(ai):`, `fix(ai):`, `docs(ai):`, or `test(ai):` to make the EGR404 contribution easy to identify. This work is separate from ELE469 Pocket Cloud.

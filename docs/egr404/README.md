# EGR404 — Pocket AI

## Building Tools with Generative AI

Pocket AI is the EGR404 addition to **Pocket**, an existing personal finance app. Signed-in users can ask questions about their records and review a seven-day Dashboard summary. Pocket calculates the figures. The OpenAI Responses API helps explain them in chat.

[Final report (DOCX)](final-report.docx) · [Presentation slides (PPTX)](final-presentation.pptx) · [Test results](results.md)

## Running Pocket AI locally

Follow the [root setup guide](../../README.md#local-setup) for Node.js, package installation, PostgreSQL migrations, and startup. Use the same `.env` file at the **repository root** for Pocket and Pocket AI. Replace these placeholders with development credentials.

```dotenv
# Server-side OpenAI access for chat
OPENAI_API_KEY="sk-..."

# Clerk authentication and local sign-in routes
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"

# PostgreSQL runtime connection and Prisma migrations
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
```

- **Chat** uses `gpt-4.1-mini`. Supply an OpenAI API key with model access and available API usage funds. A signed-in `POST /api/ai` returns HTTP 503 if the key is missing. Restart the development server after changing `.env`.
- **Dashboard summary** uses `GET /api/ai/summary`. It reads Pocket data directly and works without an OpenAI key. Both routes require Clerk sign-in and a configured database.
- **Database setup** uses `DIRECT_URL` for migrations and `DATABASE_URL` at runtime. Point both at the same development database. Inngest is unnecessary for these two routes. Only the separate summary integration script needs `TEST_CLERK_USER_ID`.

Keep `.env` out of Git. Never prefix the OpenAI key, Clerk secret, or database URLs with `NEXT_PUBLIC_`. Use sample records because chat can send recent messages and relevant financial data to OpenAI and incur API charges.

### Quick check

Sign in, visit the Dashboard, and record a completed expense dated today. Check **View Summary → Activity**, then open **Pocket AI** and ask “What are my most recent transactions?” Compare the answer with your saved record. A working Dashboard summary alone does not verify the OpenAI connection.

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

## Implementation and testing milestones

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

The EGR404 project lives inside the existing Pocket repository because the AI functionality depends directly on Pocket's application and financial data.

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
│       ├── results.md         # Testing results and findings
│       ├── final-report.docx
│       └── final-presentation.pptx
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

The tools cannot retrieve live account balances, filter transactions by account name, or inspect savings goals. Pocket AI can explain website steps, but users make changes in Pocket themselves.

### While You Were Away

Signed-in users can ask “What happened while I was away?” in Pocket AI chat. Pocket reports completed transactions dated within the past seven server-local calendar days, including today, plus overdue and upcoming bills and current-month status for configured budgets. Pocket AI explains those results using the figures returned by Pocket.

The reporting window uses transaction dates regardless of when the user last signed in or when a transaction was entered. The Dashboard modal also presents the snapshot in four tabs: **Overview**, **Activity**, **Bills**, and **Budgets**. The browser attempts to open it on the first Dashboard visit for a Clerk session. Users can dismiss it or reopen it with **View Summary**. **Ask Pocket AI** opens chat, where the selected tab determines the suggested questions when there is no saved history.

### Conversation History

Successful user/assistant exchanges are saved in PostgreSQL via Prisma. Chat restores up to 100 messages in database sequence order. The chat sends up to 10 messages to the model, including the new question. **Clear chat** deletes saved messages for the signed-in user after confirmation. History loading prunes messages older than seven days for that user. The retention cutoff uses the server's local clock, and cleanup depends on a history request. OpenAI requests use `store: false`; Pocket's history controls apply to Pocket's own message table.

---

## Grounding and evaluation

Pocket validates tool arguments and scopes financial queries to the signed-in user. The model receives structured results to explain. A response can still misinterpret those results, so the evaluation compared answers with known records and checked how the assistant handled missing data, unsupported requests, and follow-up questions.

The [evaluation methodology](evaluation.md) and [test results](results.md) distinguish manual checks from simulations. Week 6 included a failed chat-history request and retest, history restoration, and examples of revised answers about balances and bill due dates.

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

The application calls the OpenAI Responses API through the OpenAI SDK. Additional reference material includes the following projects and course resources.

- **OpenAI Cookbook** — Examples and guides for working with the OpenAI API
  https://github.com/openai/openai-cookbook

- **OpenAI Agents SDK for TypeScript** — Reference for tool/function calling, agents, guardrails, sessions, and tracing
  https://github.com/openai/openai-agents-js

- **Vercel AI SDK** — Open-source TypeScript toolkit for building AI applications with Next.js and React
  https://github.com/vercel/ai

- **Vercel AI Chatbot** — Open-source Next.js application demonstrating conversational AI, tool calling, persistence, and AI UI patterns
  https://github.com/vercel/chatbot

- **EGR404 course materials and laboratory assignments**

## Academic project scope

Pocket predates EGR404. The course contribution covers the assistant, read-only financial tools, Dashboard summary, chat history, and their evaluation. The [architecture guide](architecture.md) documents the implementation and data flow.

AI-specific commits use a scope such as `feat(ai):`, `fix(ai):`, `docs(ai):`, or `test(ai):` to make the EGR404 contribution easy to identify. This work is separate from ELE469 Pocket Cloud.

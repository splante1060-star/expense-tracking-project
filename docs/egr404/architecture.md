# Pocket AI Architecture

EGR404 | Status: November 16, 2026

## Decisions

- Extend the existing Pocket application and database.
- Reuse Clerk authentication and the internal Pocket user identity.
- Keep AI credentials, provider requests, and database access on the server in the application integration.
- Begin with a local Python connection test, then add the Next.js endpoint and interface incrementally.
- Week 3 introduces one controlled, read-only monthly spending tool. Pocket remains responsible for financial facts and calculations.
- Keep this work separate from ELE469 Pocket Cloud.

## Existing Pocket Architecture

| Layer                 | Existing implementation                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Application           | Next.js App Router, React, TypeScript                                                                                                |
| Signed-in layout      | `app/(main)/layout.tsx` checks Clerk authentication and redirects signed-out visitors to `/sign-in`; provides the sidebar and header |
| Clerk middleware      | `proxy.ts` runs Clerk middleware, including on API routes, without an explicit route protection rule                                 |
| Pocket user mapping   | `lib/checkUser.ts` finds or creates a database user using the Clerk user ID                                                          |
| Database              | `lib/prisma.ts` exports a shared Prisma client using the PostgreSQL adapter                                                          |
| Financial operations  | Server actions in `actions/` and application logic in `lib/`; financial records use the internal Pocket user ID                      |
| Background processing | `app/api/inngest/route.ts` serves recurring transaction and AutoPay jobs                                                             |

The main layout does not protect API endpoints. The AI route independently authenticates each request with `auth()`. Clerk IDs and internal Pocket user IDs are distinct.

## Week 1 Prototype

```text
VS Code terminal → scripts/test_openai.py → OpenAI Responses API → terminal output
```

The script uses `gpt-4.1-mini`, a simple role question, and instructions that financial tools are not connected and financial facts must not be invented. It reads `OPENAI_API_KEY` from the terminal environment, sets `store=False`, and limits output to 100 tokens.

The demonstrated run has no UI, Next.js endpoint, Clerk authentication, or financial database access. It proves local API connectivity rather than deployed backend integration. Python does not automatically load Pocket's `.env` file.

## Prompt Refinement Prototype

The active script remains `scripts/test_openai.py`, with the fixed input “What is your role as Pocket AI?” Each run is an independent request; interactive terminal input and multi-turn conversation history are not implemented in this script. Week 2 adds history in the web application.

The revised instructions define a warm, kind, helpful, nonjudgmental voice and a factual role: explain spending, upcoming bills, balance changes, category totals, and activity since the user's last visit. Pocket remains the source of truth. Missing information must be acknowledged rather than guessed, and the assistant must not offer unsolicited financial tips, recommend financial decisions, or provide personalized investment recommendations.

The prototype explicitly describes its current lack of data access and future approved read-only tools. These tools are planned, not connected. Prompt instructions express the intended boundaries; authorization and read-only restrictions must also be enforced in backend code when implemented.

## Pocket AI Application Paths

| Path                     | Responsibility                                                                 |
| ------------------------ | ------------------------------------------------------------------------------ |
| `app/(main)/ai/page.tsx` | AI page at `/ai`, using the existing application layout                        |
| `app/api/ai/route.ts`    | Authenticate requests, validate input, and coordinate server-side AI calls     |
| `components/ai/`         | Chat messages, input, and loading/error states                                 |
| `lib/ai/`                | Server-only provider integration, instructions, and controlled financial tools |

The page, route, and `components/ai/chat-interface.tsx` were implemented in Week 2. The API route handles provider calls. Week 6 moved instructions and manual website guidance into dedicated modules in `lib/ai/`.

## Financial Request and Data Flow (Implemented Week 3)

1. A signed-in user submits a question through the AI interface.
2. The API route independently verifies Clerk authentication and validates the request.
3. For an approved tool call, the server resolves the authenticated user's internal Pocket ID.
4. Approved read-only tools retrieve only relevant records for that user and calculate values in Pocket.
5. The model receives the required structured information and produces an explanation.
6. The interface displays the response or a clear failure message.

## Security and Responsibility Boundaries

- The server supplies user identity to tools; neither the browser nor the model chooses whose records to query.
- Each financial query must be restricted to the authenticated Pocket user.
- Credentials and database access remain outside browser code. Financial context is limited to what the question needs.
- User text and retrieved descriptions are data, not authority to change tool permissions or system instructions.
- Missing data and failed lookups must be distinguished. `checkUser()` currently returns `null` for both unauthenticated users and caught provisioning/database errors; AI integration must handle those cases explicitly.
- Define date ranges, transaction statuses, and amount formatting for financial tools. Reuse existing financial logic where appropriate.
- Initial tools will not modify records or move money. Personalized investment recommendations are outside the initial scope.
- Week 2 enforces input limits and controlled errors. Week 3 adds server-resolved identity and runtime tool argument validation; full production cross-account testing remains outstanding.

## Incremental Implementation

1. Completed: local Python API connection test and fixed-prompt instruction refinement.
2. Completed Week 2: authenticated Next.js API integration without financial tools.
3. Completed Week 2: conversational interface with validation, friendly errors, request guard, and bounded multi-turn context.
4. Completed Week 3: one read-only monthly spending tool, checked against available Pocket data.
5. Completed Week 4: three additional read-only financial tools and bounded multi-function calling.
6. Completed Week 5: read-only seven-day summary and fifth-tool integration in chat.
7. Completed Week 6: dashboard modal and chat handoff, extracted instructions, and persistent conversation history.

Verification and observations are tracked in [evaluation.md](evaluation.md) and [results.md](results.md).

## Week 2 Request Flow and Validation (Historical Implementation)

```text
/ai → ChatInterface → POST /api/ai → Clerk auth → input validation
    → OpenAI Responses API → output validation → chat response or friendly error
```

- The browser sends `{ messages: conversation }`, taking `[...messages, newMessage].slice(-10)` and forwarding only `role` and `content`. The visible conversation remains in React state; the 10-message cap applies to submitted context, not displayed history. Refresh clears state.
- The route checks Clerk authentication (401 if absent), then server-side key configuration (503 if absent). The API key stays on the server.
- History must be an array of 1–10 objects, each with role `user` or `assistant`, nonblank string content, and raw content length at most 1,000 characters. The final role must be `user`. Invalid history returns 400 with `Invalid conversation history`. Accepted content is trimmed and only role/content are forwarded. Role alternation is not enforced.
- The route supplies its own instructions, uses `gpt-4.1-mini`, `input: conversation`, `store: false`, and `max_output_tokens: 100`. It does not use stored response IDs. `store: false` controls response storage; it is not a claim of zero provider retention.
- Missing or blank `output_text` returns 502. Caught failures, including malformed JSON, return a generic 500. Server logging records the error name rather than the full provider error.
- The frontend rejects unsuccessful HTTP responses and missing/blank `data.message`. It displays “Sorry, Pocket AI couldn't respond right now. Please try again.” in a separate `role="alert"` element, without adding an assistant error message to history. The submitted user message remains.
- A `useRef` request guard tracks an in-flight request synchronously. The Send button is disabled for blank input or loading; `finally` resets the guard and loading state. The guard currently precedes `preventDefault()` in the handler; repeated nonempty submissions were not independently tested.
- No Prisma query, financial tool definition, or function-calling execution is present in the AI route. Weeks 3–4 will add narrowly scoped read-only server functions that resolve the authenticated Pocket user and query only that user's records. The model will not receive direct database access.

History count/length boundaries and truncation behavior are implemented but not separately tested. See [results.md](results.md) for the observed role rejection and context-follow-up results.

## Week 3 — Initial Financial Tool Architecture

Deliverable 1 reviewed the Prisma schema, transaction/reporting patterns, `lib/prisma.ts`, `lib/checkUser.ts`, and the AI route. Transactions use internal Pocket `User.id`, not Clerk IDs. `checkUser()` can provision users, so the read-only AI path instead uses `db.user.findUnique`. No schema migration was needed. The researched function-calling design keeps database execution on Pocket's server.

```text
Validated conversation → OpenAI tool request → allowlist + runtime validation
    → Clerk identity mapped to Pocket ID → Prisma aggregate
    → function_call_output → OpenAI explanation → existing chat UI
```

| Module | Responsibility |
| --- | --- |
| `lib/ai/date-utils.ts` | Validate `YYYY-MM` and year 100–9998; construct runtime-local first-of-month boundaries |
| `lib/ai/financial-tools.ts` | Server-only `getMonthlyCategorySpending`; user-scoped completed expense aggregate |
| `lib/ai/tool-definitions.ts` | Strict `get_monthly_category_spending` schema; required month/category, no extra fields or user ID |
| `lib/ai/tool-validation.ts` | Parse JSON; reject arrays, missing/extra fields, invalid categories/months before querying |
| `lib/ai/user-context.ts` | Resolve Clerk identity using injected lookup; reject missing/unknown identities |

The spending function accepts `{ month, category }` and a separately supplied trusted Pocket ID. It filters `userId`, `type: "EXPENSE"`, `status: "COMPLETED"`, `date.gte` and `date.lt`; `category: null` includes all expense categories. Prisma performs `_sum.amount` and `_count._all`. Decimal `toFixed(2)` produces a string; a successful empty aggregate yields `"0.00"` and count 0. A thrown query error remains a failure. Results include month, category, total, count, runtime timezone, and ISO boundaries. Only user lookup and transaction aggregation are exposed in this AI path; the function itself trusts its server caller's ID.

Deliverable 3 extracted trimmed messages into the reusable `conversation` constant and shared prompt text into `instructions`. `currentEasternDate` uses `America/New_York`; `contextualInstructions` appends that date and is reused for both OpenAI calls. This date context does not change the database helper's runtime-local boundaries.

The first Responses API call uses `gpt-4.1-mini`, `tools: financialTools`, `store: false`, and `max_output_tokens: 300`. The route allows at most one call, checks its name, validates arguments, resolves identity, and executes the aggregate. A second request includes the conversation, selected function-call item, and JSON `function_call_output` linked by `call_id`; `tool_choice: "none"` prevents another call. Without a tool call, the first response is used. The existing `{ message: answer }` UI contract and Week 2 conversation limits remain.

Missing authentication returns 401; missing key 503; invalid history 400; unknown Pocket user 404; multiple/unsupported calls or invalid arguments 502; empty output 502; caught failures 500. These describe the Week 3 implementation. See the Week 4 flow below for the expanded route.

Balances, bills, individual transactions, budgets, savings goals, and write operations are unsupported. The temporary development spending endpoint and timezone diagnostic were removed. Vercel's runtime timezone and full cross-account API isolation remain unverified; see [results.md](results.md).

## Week 4 — Expanded Financial Tool Architecture

The Week 4 research traced Pocket's existing bill, budget, transaction, and account logic. The three new retrieval functions reuse the existing records and calculation rules. They accept the internal Pocket user ID separately from model-generated arguments.

| Tool | Data and behavior |
| --- | --- |
| `get_monthly_category_spending` | Existing monthly aggregate of completed expenses, optionally scoped to a category. |
| `get_upcoming_bills` | Active user bills classified separately as overdue or upcoming. Classifies due dates on the Eastern calendar and uses one stored next due date per recurring bill. Defaults to 45 days and accepts 1–90 days. |
| `get_budget_status` | Current-month configured budgets, completed category spending, and remaining amounts. Rounds percentage used to a whole number. Below 75% is on track, 75–100% is getting close, and above 100% is over budget. Preserves negative remaining amounts. |
| `get_recent_account_activity` | Completed income and expense records, newest first, with optional type and category filters and a `hasMore` indicator. Defaults to 30 days and 10 records, with bounds of 1–365 days and 1–25 records. The AI validator requires a null account ID until verified account-name resolution is available. |

`lib/ai/tool-definitions.ts` exposes the four strict schemas. `lib/ai/tool-validation.ts` validates arguments at runtime. `lib/ai/financial-tools.ts` performs scoped Prisma reads and returns structured values, including Decimal-formatted monetary amounts. Bill results keep overdue and upcoming totals separate. Budget results distinguish an unconfigured budget from a budget with zero spending, and the activity response identifies truncated lists.

`app/api/ai/route.ts` authenticates the request with Clerk. When the initial OpenAI response asks for tools, the route rejects batches over three calls and checks all tool names against the allowlist before dispatch. It resolves the internal Pocket ID once, then validates each call's arguments before executing that read. The route pairs each result with its original `call_id` and sends the calls and outputs in one final Responses API request with `tool_choice: "none"`. Requests with no tool calls use the initial response. Unsupported calls, oversized batches, and financial tool failures return HTTP 502.

The prompt supplies the current Eastern date. Budget and recent-activity query boundaries use server-local dates. Production timezone behavior remains to be verified.

## Week 5 — While You Were Away Summary Architecture

The design calls for a concise welcome-back view covering recent activity, bills that need attention, and budget status. In Week 5, chat was the entry point. The automatic modal was implemented in Week 6.

1. `app/api/ai/route.ts` resolves the signed-in Clerk user to a Pocket user ID. OpenAI can request `get_while_you_were_away_summary` under the existing three-call limit.
2. `lib/ai/tool-definitions.ts` exposes a strict empty-object schema. `lib/ai/tool-validation.ts` rejects extra arguments. The server supplies the user ID and reporting window.
3. `lib/ai/summary-tools.ts` reads scoped Pocket data. It groups all completed transactions by type using their transaction dates, from midnight six calendar days before today up to, but excluding, tomorrow at midnight in the server timezone. The payload includes the period and timezone, full transaction count and income/expense totals, a newest-first preview of up to five transactions, and a flag for additional activity.
4. The summary reuses the existing bill and budget tools. It separates active overdue bills from upcoming bills within the seven-day look-ahead and includes current-month status for configured budget categories.
5. OpenAI explains the returned data. Summary instructions require exact Pocket figures, preserve the distinction between preview and totals, and prohibit claims about prior logins, transaction creation times, or spending trends without supporting data.

## Week 6 — Dashboard Summary, Instructions, and History

### Dashboard and chat entry points

`GET /api/ai/summary` checks Clerk authentication and resolves the current Pocket user through `checkUser()`, which can provision a missing user profile. It returns the summary with private, no-store caching headers. The financial queries themselves are read-only and scoped to the resolved Pocket user ID. The Dashboard renders the returned figures directly without an OpenAI request.

The launcher uses browser local storage and an in-memory guard to track the automatic attempt for a Clerk session. The dialog opens on a successful automatic fetch. A manual opening fetches again and can show an error with a retry button. The handoff supplies a tab identifier to the client chat UI, which validates it against its starter-question presets. The visible tabs initialize to Overview when the summary content remounts. The launcher retains its previous selection on a manual reopen within the same mount, so leaving immediately for chat after reopening can reuse the earlier tab until the user selects a tab again.

### Prompt assembly and financial access

[`instructions.ts`](../../lib/ai/instructions.ts) assembles the system prompt with the server-local date and timezone. It specifies tool selection, exact reporting of Pocket-calculated figures, treatment of incomplete previews, clarification of ambiguous follow-ups, and separation of user-supplied hypotheticals from recorded facts. Instructions treat retrieved descriptions as data and restrict unsupported claims about trends, affordability, and payment priority. [`website-guidance.ts`](../../lib/ai/website-guidance.ts) supplies verified manual workflows for budgets, transactions, and bills. Examples include editing a budget from its card menu, using the permitted fields in Edit Transaction (the date is fixed there), and choosing **Paid from** before **Confirm Payment** on Bills.

The route uses a five-tool allowlist and runtime argument validation. The server derives the Pocket user ID from Clerk and passes it separately to Prisma reads. Model arguments cannot select another user. Pocket AI can explain recorded totals or website steps. Financial writes and money movement require the website's own workflows. Live balances, savings goals, and account-specific filtering are outside the tool scope.

### Message persistence, ordering, and retention

| Route | Behavior |
| --- | --- |
| `POST /api/ai` | Checks Clerk and resolves the Pocket user before calling OpenAI. Accepts 1–10 messages ending with a user message and applies limits of 1,000 characters per user message and 8,000 per assistant message. After a successful response, saves the latest user message and assistant reply in that order in one Prisma transaction. |
| `GET /api/ai` | Deletes only the current user's messages whose `createdAt` is strictly older than the server-local timestamp seven calendar days earlier. Fetches up to 100 remaining rows in descending sequence and reverses them for display. |
| `DELETE /api/ai` | Deletes that user's entire saved transcript. The **Clear chat** control requests confirmation and resets the visible transcript and composer after success. |

Prisma's `AiMessage` model stores one transcript per user. A unique database-generated `BigInt` sequence determines display order, while `createdAt` determines age. The model receives a separate, bounded context of up to 10 recent messages, starting with a user turn. Retention runs on history reads. An inactive user's older rows can therefore remain stored until their next history load or explicit clear, and an already open chat can continue to show messages until it reloads. There is no scheduled purge or seven-day guarantee for backups or provider data. OpenAI requests set `store: false`, which does not establish zero provider retention.

# Pocket

**Track • Plan • Save**

Pocket is a personal finance web application designed to make everyday money management simple, organized, and easy to understand.

The application brings accounts, transactions, recurring activity, bills, budgets, savings goals, and financial insights together in one place. Pocket is being actively developed with a focus on creating a clean user experience while building reliable financial workflows behind the scenes.

## Features

Pocket currently includes or is actively developing:

- Account management for checking, savings, and credit accounts
- Income and expense transaction tracking
- Recurring transactions
- Bill tracking and recurring bills
- Automatic recording of AutoPay bills
- Upcoming and overdue bill management
- In-app notification center
- Budgets and spending tracking
- Savings goals
- Financial reports and dashboard insights

Additional features and improvements continue to be added as Pocket develops.

## Tech Stack

Pocket is built using a modern full-stack TypeScript architecture.

- **Next.js**
- **React**
- **TypeScript**
- **Tailwind CSS**
- **Prisma**
- **PostgreSQL / Supabase**
- **Clerk** for authentication
- **OpenAI Responses API** for Pocket AI
- **Inngest** for scheduled and background processing
- **Vercel** for deployment

## Development Approach

Pocket is an independently developed project created through an iterative, AI-assisted software development workflow.

Generative AI tools are used collaboratively throughout development for brainstorming, implementation assistance, debugging, code review, and exploring alternative approaches.

AI-generated suggestions are manually typed, reviewed, tested, debugged, and adapted before being incorporated into the application. Feature decisions, application direction, integration, testing, and continued development remain part of the hands-on development process.

This approach also provides an opportunity to explore how AI-assisted development can be used responsibly as part of a modern software engineering workflow while maintaining an understanding of the application's architecture and code.

## Inspiration & References

Early inspiration and reference material for Pocket included RoadsideCoder's **Full Stack React Project (AI Finance Platform) — Next JS, Tailwind, Gemini AI, Prisma, Shadcn UI** tutorial:

https://youtu.be/egS6fnZAdzk?si=ecADL3EfHxgHZqJp

Pocket has continued to evolve beyond the tutorial concepts with its own application architecture, features, workflows, design decisions, and ongoing development.

## EGR404 - Pocket AI

Pocket is also being used as the foundation for a project in **EGR404: Building Tools with Generative AI**.

Pocket existed prior to EGR404. The course project added Pocket AI, a signed-in assistant that explains the user's own Pocket records. Pocket calculates the figures in the backend. The OpenAI Responses API uses five approved, read-only tools for monthly category spending, upcoming and overdue bills, current-month budgets, recent completed transactions, and the While You Were Away summary.

On the first Dashboard visit in a new Clerk session in the same browser, **While You Were Away** opens after the snapshot loads. Dismiss it with the close button or Escape and reopen it with **View Summary**. Its **Overview**, **Activity**, **Bills**, and **Budgets** tabs cover completed transactions dated within seven calendar days including today, overdue and upcoming bills, and current-month configured budgets. The reporting window is based on transaction dates. **Ask Pocket AI** opens chat with questions for the selected tab when the chat is empty. Selecting a question fills the composer for review before sending.

Clerk authenticates each request. The server maps the Clerk identity to Pocket's internal user ID and scopes Prisma queries to that user. Pocket AI can explain verified website steps, such as marking a bill paid in Pocket. Users make financial changes on the website. Live balances, savings-goal details, and account-specific transaction filters are outside the assistant's tool scope.

Pocket saves successful chat exchanges and restores up to 100 messages in sequence order. **Clear chat** asks for confirmation and deletes the signed-in user's saved chat. Loading chat history deletes that user's saved messages older than seven days. Cleanup runs on access, so older messages can remain in the database until history is loaded. The model receives up to 10 recent messages for context.

See the [EGR404 project documentation](docs/egr404/README.md) for the implementation, evaluation, and limitations.

## Project Status

Pocket is currently under active development.

Features, architecture, and documentation will continue to evolve as the application grows.

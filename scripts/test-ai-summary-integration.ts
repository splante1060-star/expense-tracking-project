import "dotenv/config";

import assert from "node:assert/strict";

import { db } from "../lib/prisma";
import { getWhileYouWereAwaySummary } from "../lib/ai/summary-tools";

async function main() {
  const clerkUserId = process.env.TEST_CLERK_USER_ID;

  if (!clerkUserId) {
    throw new Error(
      "Set TEST_CLERK_USER_ID to the Clerk ID of your local test account.",
    );
  }

  const user = await db.user.findUnique({
    where: { clerkUserId },
    select: { id: true },
  });

  if (!user) {
    throw new Error("Test user not found.");
  }

  const summary = await getWhileYouWereAwaySummary(user.id);

  const startDate = new Date(summary.period.startDate);
  const endDateExclusive = new Date(summary.period.endDateExclusive);

  const [income, expenses, transactionCount] = await Promise.all([
    db.transaction.aggregate({
      where: {
        userId: user.id,
        status: "COMPLETED",
        type: "INCOME",
        date: {
          gte: startDate,
          lt: endDateExclusive,
        },
      },
      _sum: { amount: true },
    }),

    db.transaction.aggregate({
      where: {
        userId: user.id,
        status: "COMPLETED",
        type: "EXPENSE",
        date: {
          gte: startDate,
          lt: endDateExclusive,
        },
      },
      _sum: { amount: true },
    }),

    db.transaction.count({
      where: {
        userId: user.id,
        status: "COMPLETED",
        date: {
          gte: startDate,
          lt: endDateExclusive,
        },
      },
    }),
  ]);

  assert.equal(
    summary.activity.incomeTotal,
    income._sum.amount?.toFixed(2) ?? "0.00",
  );

  assert.equal(
    summary.activity.expenseTotal,
    expenses._sum.amount?.toFixed(2) ?? "0.00",
  );

  assert.equal(summary.activity.transactionCount, transactionCount);

  console.log("PASS: Summary totals match independent database queries");

  assert.equal(summary.period.days, 7);
  assert.match(summary.activity.incomeTotal, /^\d+\.\d{2}$/);
  assert.match(summary.activity.expenseTotal, /^\d+\.\d{2}$/);

  assert.ok(summary.activity.recentTransactions.length <= 5);

  assert.equal(summary.bills.overdueCount, summary.bills.overdue.length);
  assert.equal(summary.bills.upcomingCount, summary.bills.upcoming.length);
  assert.equal(summary.budgets.budgetCount, summary.budgets.budgets.length);

  console.log("PASS: Summary structure and data formatting");

  assert.equal(summary.activity.transactionCount, 0);
  assert.equal(summary.activity.incomeTotal, "0.00");
  assert.equal(summary.activity.expenseTotal, "0.00");
  assert.equal(summary.activity.recentTransactions.length, 0);

  assert.equal(summary.bills.overdueCount, 0);
  assert.equal(summary.bills.upcomingCount, 0);

  assert.equal(summary.budgets.budgetCount, 0);

  console.log("PASS: Empty account returns no financial records");

  console.log(
    JSON.stringify(
      {
        period: summary.period,
        activity: summary.activity,
        bills: summary.bills,
        budgets: summary.budgets,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });

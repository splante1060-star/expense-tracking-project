import "server-only";

import { db } from "../prisma";

import { getRecentActivityDateRange } from "./date-utils";
import { calculateActivityTotals } from "./summary-utils";

import {
  getRecentAccountActivity,
  getUpcomingBills,
  getBudgetStatus,
  type RecentAccountActivityItem,
  type UpcomingBillsOutput,
  type BudgetStatusOutput,
} from "./financial-tools";

export type WhileYouWereAwaySummary = {
  period: {
    days: number;
    startDate: string;
    endDateExclusive: string;
    timezone: string;
  };
  activity: {
    transactionCount: number;
    incomeTotal: string;
    expenseTotal: string;
    recentTransactions: RecentAccountActivityItem[];
    hasMore: boolean;
  };
  bills: UpcomingBillsOutput;
  budgets: BudgetStatusOutput;
};

async function getSevenDayActivityTotals(
  pocketUserId: string,
  startDate: Date,
  endDateExclusive: Date,
) {
  const results = await db.transaction.groupBy({
    by: ["type"],
    where: {
      userId: pocketUserId,
      status: "COMPLETED",
      date: {
        gte: startDate,
        lt: endDateExclusive,
      },
    },
    _sum: {
      amount: true,
    },
    _count: {
      _all: true,
    },
  });

  return calculateActivityTotals(
    results.map((result) => ({
      type: result.type,
      amount: result._sum.amount?.toFixed(2) ?? "0.00",
      count: result._count._all,
    })),
  );
}

export async function getWhileYouWereAwaySummary(
  pocketUserId: string,
): Promise<WhileYouWereAwaySummary> {
  if (!pocketUserId.trim()) {
    throw new Error("Pocket user ID is required");
  }

  const days = 7;
  const now = new Date();

  const { startDate, endDateExclusive } = getRecentActivityDateRange(days, now);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [totals, recentActivity, bills, budgets] = await Promise.all([
    getSevenDayActivityTotals(pocketUserId, startDate, endDateExclusive),
    getRecentAccountActivity(
      {
        days,
        limit: 5,
        type: null,
        category: null,
        accountId: null,
      },
      pocketUserId,
    ),
    getUpcomingBills({ windowDays: 7 }, pocketUserId, now),
    getBudgetStatus({ category: null }, pocketUserId, now),
  ]);

  return {
    period: {
      days,
      startDate: startDate.toISOString(),
      endDateExclusive: endDateExclusive.toISOString(),
      timezone,
    },
    activity: {
      ...totals,
      recentTransactions: recentActivity.transactions,
      hasMore: recentActivity.hasMore,
    },
    bills,
    budgets,
  };
}

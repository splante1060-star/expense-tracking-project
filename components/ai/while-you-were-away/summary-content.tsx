"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChartPie,
  ReceiptText,
} from "lucide-react";

import type { WhileYouWereAwaySummary } from "@/lib/ai/summary-tools";

export type SummaryTab = "overview" | "activity" | "bills" | "budgets";

type SummaryContentProps = {
  summary: WhileYouWereAwaySummary;
  onTabChange?: (tab: SummaryTab) => void;
};

const tabs: { id: SummaryTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "activity", label: "Activity" },
  { id: "bills", label: "Bills" },
  { id: "budgets", label: "Budgets" },
];

function money(amount: string) {
  return Number(amount).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function formatDate(date: string, timezone: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: timezone,
  }).format(new Date(date));
}

function categoryLabel(category: string) {
  return category
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function SummaryContent({
  summary,
  onTabChange,
}: SummaryContentProps) {
  const [activeTab, setActiveTab] = useState<SummaryTab>("overview");

  const { period, activity, bills, budgets } = summary;

  const budgetAlerts = budgets.budgets.filter(
    (budget) => budget.status !== "on_track",
  );

  const hasFinancialData =
    activity.transactionCount > 0 ||
    bills.overdueCount > 0 ||
    bills.upcomingCount > 0 ||
    budgets.budgetCount > 0;

  const periodStart = formatDate(period.startDate, period.timezone);
  const periodEnd = formatDate(
    new Date(new Date(period.endDateExclusive).getTime() - 1).toISOString(),
    period.timezone,
  );

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <p className="text-sm font-medium text-(--pocket-blue-dark)">
          Welcome back! Here's your latest financial snapshot.
        </p>

        <p className="text-xs text-(--pocket-blue-medium)">
          {periodStart}–{periodEnd} · Past {period.days} days
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          {
            value: activity.transactionCount,
            label: "Transactions",
          },
          {
            value:
              bills.overdueCount > 0 ? bills.overdueCount : bills.upcomingCount,
            label: bills.overdueCount > 0 ? "Overdue bills" : "Bills due soon",
          },
          {
            value: budgetAlerts.length,
            label: "Budget alerts",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-(--pocket-blue-light) p-3"
          >
            <p className="text-xl font-semibold text-(--pocket-blue-dark)">
              {item.value}
            </p>
            <p className="text-xs text-(--pocket-blue-medium)">{item.label}</p>
          </div>
        ))}
      </div>

      <div
        role="tablist"
        aria-label="Financial summary sections"
        className="grid grid-cols-4 gap-1 rounded-xl bg-(--pocket-blue-light) p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`summary-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="summary-tab-panel"
            onClick={() => {
              setActiveTab(tab.id);
              onTabChange?.(tab.id);
            }}
            className={`rounded-lg px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === tab.id
                ? "bg-white text-(--pocket-blue-dark) shadow-sm"
                : "text-(--pocket-blue-medium) hover:bg-white/60"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id="summary-tab-panel"
        role="tabpanel"
        aria-labelledby={`summary-tab-${activeTab}`}
        className="min-h-44 space-y-4"
      >
        {activeTab === "overview" && (
          <>
            {!hasFinancialData ? (
              <p className="text-sm text-(--pocket-blue-medium)">
                No recent financial activity, bills, or configured budgets were
                found. Your snapshot will update as you use Pocket.
              </p>
            ) : (
              <>
                <section className="space-y-2">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <ReceiptText size={18} />
                    Recent activity
                  </h3>
                  <p className="text-sm">
                    {activity.transactionCount} completed transactions
                    {" · "}Income: {money(activity.incomeTotal)}
                    {" · "}Expenses: {money(activity.expenseTotal)}
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <AlertTriangle size={18} />
                    Bills to watch
                  </h3>
                  <p className="text-sm">
                    {bills.overdueCount} overdue bills totaling{" "}
                    {money(bills.overdueTotal)}. {bills.upcomingCount} bills due
                    within the next seven days.
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <ChartPie size={18} />
                    Budget check-in
                  </h3>
                  <p className="text-sm">
                    {budgets.budgetCount} configured budgets for {budgets.month}
                    , with {budgetAlerts.length} requiring attention.
                  </p>
                </section>
              </>
            )}
          </>
        )}

        {activeTab === "activity" && (
          <section className="space-y-3">
            <h3 className="font-semibold">
              Completed transactions · Past 7 days
            </h3>

            <p className="text-sm text-(--pocket-blue-medium)">
              {activity.transactionCount} total transactions
              {" · "}Income {money(activity.incomeTotal)}
              {" · "}Expenses {money(activity.expenseTotal)}
            </p>

            {activity.recentTransactions.length === 0 ? (
              <p className="text-sm">
                No completed transactions in this period.
              </p>
            ) : (
              activity.recentTransactions.map((transaction, index) => (
                <div
                  key={`${transaction.date}-${index}`}
                  className="flex items-center justify-between gap-3 border-b border-(--pocket-blue-soft) pb-3 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {transaction.description ??
                        categoryLabel(transaction.category)}
                    </p>
                    <p className="text-xs text-(--pocket-blue-medium)">
                      {formatDate(transaction.date, period.timezone)}
                      {" · "}
                      {transaction.accountName}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-semibold">
                    {transaction.type === "INCOME" ? "+" : "−"}
                    {money(transaction.amount)}
                  </p>
                </div>
              ))
            )}

            {activity.hasMore && (
              <p className="text-xs text-(--pocket-blue-medium)">
                Showing the five most recent transactions. Additional completed
                transactions exist.
              </p>
            )}
          </section>
        )}

        {activeTab === "bills" && (
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <CalendarDays size={18} />
              Bills and deadlines
            </h3>

            {bills.overdue.length === 0 && bills.upcoming.length === 0 ? (
              <p className="text-sm">
                No overdue bills or bills due within the next seven days were
                found.
              </p>
            ) : (
              <>
                {bills.overdue.map((bill, index) => (
                  <div
                    key={`overdue-${index}`}
                    className="flex justify-between gap-3 border-b border-(--pocket-blue-soft) pb-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{bill.name}</p>
                      <p className="text-xs text-red-600">
                        Overdue · {bill.dueDate}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {money(bill.amount)}
                    </p>
                  </div>
                ))}

                {bills.upcoming.map((bill, index) => (
                  <div
                    key={`upcoming-${index}`}
                    className="flex justify-between gap-3 border-b border-(--pocket-blue-soft) pb-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{bill.name}</p>
                      <p className="text-xs text-(--pocket-blue-medium)">
                        {bill.status === "today"
                          ? "Due today"
                          : `Due ${bill.dueDate}`}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {money(bill.amount)}
                    </p>
                  </div>
                ))}
              </>
            )}
          </section>
        )}

        {activeTab === "budgets" && (
          <section className="space-y-4">
            <h3 className="font-semibold">Budget status · {budgets.month}</h3>

            {budgets.budgets.length === 0 ? (
              <p className="text-sm">No budgets are currently configured.</p>
            ) : (
              budgets.budgets.map((budget) => (
                <div key={budget.category} className="space-y-2">
                  <div className="flex justify-between gap-2 text-sm">
                    <p className="font-medium">
                      {categoryLabel(budget.category)}
                    </p>
                    <p>
                      {money(budget.spent)} / {money(budget.limit)}
                    </p>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-(--pocket-blue-light)">
                    <div
                      className={`h-full rounded-full ${
                        budget.status === "over_budget"
                          ? "bg-red-500"
                          : budget.status === "getting_close"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, budget.percentUsed),
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-(--pocket-blue-medium)">
                    {budget.percentUsed}% used
                    {" · "}
                    {budget.status === "over_budget"
                      ? `Over budget by ${money(
                          String(Math.abs(Number(budget.remaining))),
                        )}`
                      : `${money(budget.remaining)} remaining`}
                    {" · "}
                    {budget.status.replaceAll("_", " ")}
                  </p>
                </div>
              ))
            )}
          </section>
        )}
      </div>
    </div>
  );
}

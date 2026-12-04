import { currentUser } from "@clerk/nextjs/server";
import { checkUser } from "@/lib/checkUser";
import { getDashboardSummary, getDashboardDetails } from "@/lib/dashboard-data";
import { getPocketInsights } from "@/lib/pocket-insights";
import { db } from "@/lib/prisma";

import AddTransactionButton from "@/components/dashboard/add-transaction-button";
import DashboardHeader from "@/components/dashboard/dash-header";
import SummaryCards from "@/components/dashboard/summary-cards";
import MonthlySpending from "@/components/dashboard/monthly-spending";
import UpcomingPayments from "@/components/dashboard/upcoming-payments";
import BudgetStatus from "@/components/dashboard/budget-status";
import SavingsGoals from "@/components/dashboard/savings-goals";
import RecentTransactions from "@/components/dashboard/recent-transactions";
import PocketInsights from "@/components/dashboard/pocket-insights";
import SummaryLauncher from "@/components/ai/while-you-were-away/summary-launcher";

type DashboardPageProps = {
  searchParams: Promise<{
    month?: string;
  }>;
};

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await currentUser();
  const dbUser = await checkUser();

  const { month } = await searchParams;

  const now = new Date();

  const currentMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1,
  ).padStart(2, "0")}`;

  const selectedMonthValue =
    month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : currentMonth;

  const selectedMonth = new Date(`${selectedMonthValue}-01T12:00:00`);

  const monthLabel = selectedMonth.toLocaleDateString("en-US", {
    month: "long",
  });

  const firstName = user?.firstName ?? "there";

  const accounts = dbUser
    ? await db.account.findMany({
        where: {
          userId: dbUser.id,
        },
        orderBy: [
          {
            isDefault: "desc",
          },
          {
            createdAt: "asc",
          },
        ],
      })
    : [];

  const serializedAccounts = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    type: account.type,
    balance: account.balance.toNumber(),
    isDefault: account.isDefault,
  }));

  const [summary, details, insights] = dbUser
    ? await Promise.all([
        getDashboardSummary({
          userId: dbUser.id,
          selectedMonth,
        }),
        getDashboardDetails({
          userId: dbUser.id,
          selectedMonth,
        }),
        getPocketInsights({
          userId: dbUser.id,
          selectedMonth,
        }),
      ])
    : [
        {
          availableToSpend: 0,
          spentThisMonth: 0,
          monthlyBudget: 0,
          upcomingPayments: 0,
          currentSavings: 0,
          savingsTarget: 0,
        },
        {
          monthlySpending: [],
          totalSpent: 0,
          upcomingPayments: [],
          totalBills: 0,
          budgetStatus: [],
          savingsGoals: [],
          recentTransactions: [],
        },
        [],
      ];

  return (
    <div className="space-y-6">
      <DashboardHeader
        firstName={firstName}
        selectedMonth={selectedMonthValue}
        summaryAction={<SummaryLauncher />}
        addTransactionAction={
          <AddTransactionButton accounts={serializedAccounts} />
        }
      />

      <SummaryCards
        monthLabel={monthLabel}
        availableToSpend={summary.availableToSpend}
        spentThisMonth={summary.spentThisMonth}
        monthlyBudget={summary.monthlyBudget}
        upcomingPayments={summary.upcomingPayments}
        currentSavings={summary.currentSavings}
        savingsTarget={summary.savingsTarget}
      />
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <MonthlySpending
          spending={details.monthlySpending}
          totalSpent={details.totalSpent}
          monthLabel={monthLabel}
          selectedMonth={selectedMonthValue}
        />

        <UpcomingPayments payments={details.upcomingPayments} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <BudgetStatus budgets={details.budgetStatus} monthLabel={monthLabel} />
        <SavingsGoals goals={details.savingsGoals} />
        <RecentTransactions transactions={details.recentTransactions} />
      </div>

      <PocketInsights insights={insights} />
    </div>
  );
}

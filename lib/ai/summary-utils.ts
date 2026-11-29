export type ActivityTotalsRow = {
  type: "INCOME" | "EXPENSE";
  amount: string;
  count: number;
};

export function calculateActivityTotals(rows: ActivityTotalsRow[]) {
  let incomeCents = 0;
  let expenseCents = 0;
  let transactionCount = 0;

  for (const row of rows) {
    if (
      !Number.isSafeInteger(row.count) ||
      row.count < 0 ||
      !/^\d+\.\d{2}$/.test(row.amount)
    ) {
      throw new Error("Invalid financial aggregation result");
    }

    const [dollars, cents] = row.amount.split(".");
    const amountCents = Number(dollars) * 100 + Number(cents);

    if (!Number.isSafeInteger(amountCents)) {
      throw new Error("Financial total exceeds safe integer precision");
    }

    transactionCount += row.count;

    if (!Number.isSafeInteger(transactionCount)) {
      throw new Error("Transaction count exceeds safe integer precision");
    }

    if (row.type === "INCOME") {
      incomeCents += amountCents;
    } else if (row.type === "EXPENSE") {
      expenseCents += amountCents;
    } else {
      throw new Error("Invalid transaction type");
    }

    if (
      !Number.isSafeInteger(incomeCents) ||
      !Number.isSafeInteger(expenseCents)
    ) {
      throw new Error("Financial total exceeds safe integer precision");
    }
  }

  return {
    transactionCount,
    incomeTotal: (incomeCents / 100).toFixed(2),
    expenseTotal: (expenseCents / 100).toFixed(2),
  };
}

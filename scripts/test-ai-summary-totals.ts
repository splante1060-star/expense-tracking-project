import assert from "node:assert/strict";

import { calculateActivityTotals } from "../lib/ai/summary-utils";

let passed = 0;

function test(name: string, run: () => void) {
  run();
  console.log(`PASS: ${name}`);
  passed++;
}

// 1. Empty financial activity
test("Empty activity returns zero totals", () => {
  assert.deepEqual(calculateActivityTotals([]), {
    transactionCount: 0,
    incomeTotal: "0.00",
    expenseTotal: "0.00",
  });
});

// 2. Expenses only
test("Expense-only activity", () => {
  const result = calculateActivityTotals([
    { type: "EXPENSE", amount: "86.40", count: 3 },
  ]);

  assert.equal(result.transactionCount, 3);
  assert.equal(result.expenseTotal, "86.40");
  assert.equal(result.incomeTotal, "0.00");
});

// 3. Income and expenses
test("Income and expenses remain separate", () => {
  const result = calculateActivityTotals([
    { type: "INCOME", amount: "1250.00", count: 1 },
    { type: "EXPENSE", amount: "94.75", count: 4 },
  ]);

  assert.equal(result.transactionCount, 5);
  assert.equal(result.incomeTotal, "1250.00");
  assert.equal(result.expenseTotal, "94.75");
});

// 4. Exact decimal precision
test("Decimal totals preserve cents", () => {
  const result = calculateActivityTotals([
    { type: "EXPENSE", amount: "0.10", count: 1 },
    { type: "EXPENSE", amount: "0.20", count: 1 },
  ]);

  assert.equal(result.expenseTotal, "0.30");
});

// 5. Full aggregate independent of preview limit
test("Transaction totals are independent of preview size", () => {
  const result = calculateActivityTotals([
    { type: "EXPENSE", amount: "350.00", count: 35 },
  ]);

  assert.equal(result.transactionCount, 35);
  assert.equal(result.expenseTotal, "350.00");

  const previewCount = 5;
  assert.ok(result.transactionCount > previewCount);
});

// 6. Invalid result rejection
test("Invalid aggregation results are rejected", () => {
  assert.throws(() =>
    calculateActivityTotals([{ type: "EXPENSE", amount: "12.345", count: 1 }]),
  );
});

console.log(`\n${passed}/6 tests passed`);

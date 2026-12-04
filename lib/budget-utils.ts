export type BudgetStatus =
  | "on_track"
  | "getting_close"
  | "budget_reached"
  | "over_budget";

export function getBudgetMetrics(spent: number, limit: number) {
  const spentCents = Math.round(spent * 100);
  const limitCents = Math.round(limit * 100);

  const percent = limitCents > 0 ? (spentCents / limitCents) * 100 : 0;

  const remaining = (limitCents - spentCents) / 100;

  let status: BudgetStatus = "on_track";

  if (spentCents > limitCents) {
    status = "over_budget";
  } else if (limitCents > 0 && spentCents === limitCents) {
    status = "budget_reached";
  } else if (limitCents > 0 && spentCents * 4 >= limitCents * 3) {
    status = "getting_close";
  }

  return {
    percent,
    remaining,
    status,
    barWidth: Math.min(Math.max(percent, 0), 100),
  };
}

export function formatBudgetPercent(percent: number) {
  return `${Math.floor(percent)}%`;
}

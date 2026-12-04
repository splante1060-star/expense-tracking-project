import { Check, TriangleAlert, X } from "lucide-react";
import type { BudgetStatus } from "./budget-utils";

export const budgetStatusColors = {
  on_track: "#477d69",
  getting_close: "#b9664d",
  budget_reached: "#62568f",
  over_budget: "#a6534b",
} satisfies Record<BudgetStatus, string>;

export const budgetStatusStyles = {
  on_track: {
    label: "On track",
    icon: Check,
    iconClass: "bg-(--pocket-green-light) text-(--pocket-green-dark)",
    barClass: "bg-(--pocket-green)",
  },
  getting_close: {
    label: "Getting close",
    icon: TriangleAlert,
    iconClass: "bg-(--pocket-orange-light) text-(--pocket-orange-dark)",
    barClass: "bg-(--pocket-orange)",
  },
  budget_reached: {
    label: "Budget reached",
    icon: Check,
    iconClass: "bg-(--pocket-purple-light) text-(--pocket-purple-dark)",
    barClass: "bg-(--pocket-purple)",
  },
  over_budget: {
    label: "Over budget",
    icon: X,
    iconClass: "bg-(--pocket-red-light) text-(--pocket-red-dark)",
    barClass: "bg-(--pocket-red)",
  },
} satisfies Record<
  BudgetStatus,
  {
    label: string;
    icon: typeof Check;
    iconClass: string;
    barClass: string;
  }
>;

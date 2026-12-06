import { CATEGORY_COLORS, FALLBACK_COLORS } from "../constants/categories";
import type { BudgetData, Expense, InsightsData, InsightsTimeframe } from "../types/budget";
import { isThisMonth, isThisWeek, isThisYear } from "./date";
import { isIncomeTransaction } from "./transactions";

const DONUT_RADIUS = 74;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function getDaysInCurrentMonth(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

/**
 * Computes category breakdown, percentages, and SVG donut slice stroke parameters
 * for the selected timeframe ("week" | "month" | "year").
 */
export function computeInsights(
  data: BudgetData | null,
  timeframe: InsightsTimeframe = "month",
  yearExpenses?: Expense[],
  yearBudget?: number,
  yearBudgetMonths?: number,
): InsightsData {
  const sourceExpenses =
    timeframe === "year" && yearExpenses ? yearExpenses : data?.expenses ?? [];

  const filteredExpenses = sourceExpenses.filter((item) => {
    if (isIncomeTransaction(item)) return false;
    if (timeframe === "week") return isThisWeek(item.date);
    if (timeframe === "year") return isThisYear(item.date);
    return isThisMonth(item.date);
  });

  const total = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);
  const monthlyBudget = data?.budget ?? 0;

  let budget = monthlyBudget;
  if (timeframe === "week") {
    const daysInMonth = getDaysInCurrentMonth();
    budget = Math.round((monthlyBudget / daysInMonth) * 7);
  } else if (timeframe === "year") {
    const savedSum = yearBudget ?? 0;
    const savedMonths = yearBudgetMonths ?? 0;
    if (savedMonths >= 12) {
      budget = savedSum;
    } else if (savedMonths > 0) {
      budget = savedSum + (12 - savedMonths) * monthlyBudget;
    } else {
      budget = monthlyBudget * 12;
    }
  }

  const pct = budget > 0 ? Math.min(100, Math.round((total / budget) * 100)) : 0;
  const remaining = Math.max(0, budget - total);

  // Group and sum by category
  const categoryMap = new Map<string, number>();
  filteredExpenses.forEach((item) => {
    const cat = item.category || "Other";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + item.amount);
  });

  const categories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount], index) => {
      const color = CATEGORY_COLORS[name] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];
      return {
        name,
        amount,
        color,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
      };
    });

  // Calculate SVG stroke parameters for donut chart slices
  const slices = categories.map((cat, idx) => {
    const accumulatedRatio = categories
      .slice(0, idx)
      .reduce((sum, item) => sum + (total > 0 ? item.amount / total : 0), 0);
    const ratio = total > 0 ? cat.amount / total : 0;
    const strokeDash = ratio * DONUT_CIRCUMFERENCE;
    const strokeOffset = -(accumulatedRatio * DONUT_CIRCUMFERENCE);
    const gap = categories.length > 1 ? 3 : 0;
    const strokeLength = Math.max(0, strokeDash - gap);

    return {
      ...cat,
      strokeDasharray: `${strokeLength} ${DONUT_CIRCUMFERENCE}`,
      strokeDashoffset: strokeOffset,
    };
  });

  return {
    total,
    budget,
    remaining,
    pct,
    categories,
    slices,
    count: filteredExpenses.length,
  };
}

import type { Expense, TransactionType } from "../types/budget";
import { formatExpenseDate } from "./date";

const INCOME_CATEGORIES_SET = new Set([
  "Income",
  "Salary",
  "Freelance",
  "Gift",
  "Refund",
]);

/**
 * Determines whether a transaction is income based on type or category.
 */
export function isIncomeTransaction(item: Expense): boolean {
  return item.type === "income" || INCOME_CATEGORIES_SET.has(item.category ?? "");
}

const EXPENSE_KEYWORDS: [string, RegExp][] = [
  [
    "Food",
    /\b(lunch|dinner|breakfast|brunch|coffee|tea|chai|snack|cafe|restaurant|pizza|burger|biryani|dosa|zomato|swiggy|meal|drink|juice|ice cream|bakery)\b/i,
  ],
  [
    "Groceries",
    /\b(milk|bread|egg|eggs|vegetable|veggies|fruit|fruits|grocery|groceries|supermarket|mart|blinkit|zepto|instamart|bigbasket|rice|flour|oil|sugar|curd|paneer)\b/i,
  ],
  [
    "Transport",
    /\b(bus|metro|train|auto|cab|taxi|uber|ola|rapido|petrol|diesel|fuel|gas|parking|toll|flight|ticket|fare|commute|rickshaw)\b/i,
  ],
  [
    "Bills",
    /\b(bill|bills|electricity|power|water|wifi|internet|broadband|recharge|mobile|phone|rent|emi|subscription|netflix|spotify|gas cylinder|maintenance|insurance)\b/i,
  ],
];

const INCOME_KEYWORDS: [string, RegExp][] = [
  ["Salary", /\b(salary|payroll|stipend|wages|paycheck)\b/i],
  ["Freelance", /\b(freelance|client|consulting|project|gig|invoice)\b/i],
  ["Gift", /\b(gift|birthday|bonus|present|cashback|reward)\b/i],
  ["Refund", /\b(refund|return|reimbursement|reimburse|reversal)\b/i],
];

/**
 * Suggests a category based on the transaction title and type.
 * Returns null if no strong keyword match is found.
 */
export function suggestCategory(title: string, type: TransactionType): string | null {
  const trimmed = title.trim();
  if (!trimmed) return null;

  const rules = type === "income" ? INCOME_KEYWORDS : EXPENSE_KEYWORDS;
  for (const [category, pattern] of rules) {
    if (pattern.test(trimmed)) {
      return category;
    }
  }
  return null;
}

export type TransactionGroup = {
  label: string;
  items: Expense[];
};

/**
 * Groups transactions by date label ("Today", "Yesterday", or short date like "11 Nov")
 * while preserving the existing sort order.
 */
export function groupTransactionsByDate(transactions: Expense[]): TransactionGroup[] {
  const groups: TransactionGroup[] = [];
  const labelIndex = new Map<string, number>();

  for (const item of transactions) {
    const label = formatExpenseDate(item.date);
    const existingIdx = labelIndex.get(label);
    if (existingIdx !== undefined) {
      groups[existingIdx].items.push(item);
    } else {
      labelIndex.set(label, groups.length);
      groups.push({ label, items: [item] });
    }
  }

  return groups;
}

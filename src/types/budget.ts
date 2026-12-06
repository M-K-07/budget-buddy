/**
 * Core type definitions for the Daily Budget application.
 */

export type TransactionType = "expense" | "income";

export type ThemeMode = "light" | "dark" | "auto";

export type Expense = {
  id: string;
  title: string;
  amount: number;
  date: string; // ISO 8601 string
  category?: string;
  type?: TransactionType;
};

export type BudgetData = {
  budget: number;
  expenses: Expense[];
};

export type ModalType =
  | "budget"
  | "add-transaction"
  | "edit-transaction"
  | "edit-name"
  | "currency"
  | "all-transactions"
  | null;

export type InsightsTimeframe = "week" | "month" | "year";

export type CategorySummary = {
  name: string;
  amount: number;
  color: string;
  pct: number;
};

export type CategorySlice = {
  name: string;
  amount: number;
  color: string;
  pct: number;
  strokeDasharray: string;
  strokeDashoffset: number;
};

export type InsightsData = {
  total: number;
  budget: number;
  remaining: number;
  pct: number;
  categories: CategorySummary[];
  slices: CategorySlice[];
  count: number;
};

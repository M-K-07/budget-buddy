import {
  ArrowDownLeft,
  Car,
  Gift,
  RefreshCw,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react-native";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Bills",
  "Other",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Gift",
  "Refund",
  "Other",
] as const;

export const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
  "Income",
] as const;

/**
 * Maps category names to their corresponding Lucide icon component.
 */
export const CATEGORY_ICONS: Record<string, typeof Utensils> = {
  Food: Utensils,
  Groceries: ShoppingBag,
  Transport: Car,
  Bills: Zap,
  Salary: TrendingUp,
  Freelance: ArrowDownLeft,
  Gift: Gift,
  Refund: RefreshCw,
  Income: ArrowDownLeft,
  Other: Tag,
};

/**
 * Aesthetic category colors for charts, tags, and progress indicators.
 */
export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#F59E0B",
  Groceries: "#10B981",
  Transport: "#38BDF8",
  Bills: "#8B5CF6",
  Salary: "#059669",
  Freelance: "#0D9488",
  Gift: "#F43F5E",
  Refund: "#06B6D4",
  Other: "#A1A1AA",
};

/** Backwards-compatible alias */
export const INSIGHTS_COLORS = CATEGORY_COLORS;

/**
 * Fallback color wheel if a custom/unknown category is rendered.
 */
export const FALLBACK_COLORS = [
  "#F59E0B",
  "#10B981",
  "#38BDF8",
  "#8B5CF6",
  "#F43F5E",
  "#0D9488",
  "#06B6D4",
  "#A1A1AA",
];

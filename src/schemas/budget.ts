import { ALL_CATEGORIES } from "../constants/categories";

const ALLOWED_CATEGORIES_SET = new Set<string>(ALL_CATEGORIES);

/**
 * Validates budget input amount.
 * Returns { valid: true, value: number } or { valid: false, error: string }
 */
export function validateBudgetAmount(rawAmount: string | number): {
  valid: boolean;
  value?: number;
  error?: string;
} {
  const parsed =
    typeof rawAmount === "number"
      ? rawAmount
      : Number(String(rawAmount).replace(/,/g, "").trim());

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, error: "Enter a valid monthly budget amount." };
  }

  return { valid: true, value: parsed };
}

/**
 * Validates transaction inputs (title, amount, category, type).
 */
export function validateTransactionInput(input: {
  title?: unknown;
  amount?: unknown;
  category?: unknown;
  type?: unknown;
}): {
  valid: boolean;
  data?: {
    title: string;
    amount: number;
    category: string;
    type: "expense" | "income";
  };
  error?: string;
} {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    return { valid: false, error: "Please enter a transaction title." };
  }
  if (title.length > 120) {
    return { valid: false, error: "Title must be 120 characters or fewer." };
  }

  const rawAmount =
    typeof input.amount === "number"
      ? input.amount
      : Number(String(input.amount).replace(/,/g, "").trim());

  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return { valid: false, error: "Enter an amount greater than zero." };
  }

  const type = input.type === "income" ? "income" : "expense";

  let category = typeof input.category === "string" ? input.category.trim() : "";
  if (!ALLOWED_CATEGORIES_SET.has(category)) {
    category = type === "income" ? "Income" : "Other";
  }

  return {
    valid: true,
    data: {
      title,
      amount: rawAmount,
      category,
      type,
    },
  };
}


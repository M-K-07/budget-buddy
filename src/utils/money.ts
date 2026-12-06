import { CURRENCY_MAP, type CurrencyCode } from "../constants/currencies";

let activeCurrency: CurrencyCode = "INR";

export function setActiveCurrency(code: CurrencyCode): void {
  activeCurrency = code;
}

export function getActiveCurrency(): CurrencyCode {
  return activeCurrency;
}

/**
 * Formats a numeric amount using the active or specified currency (e.g. ₹24,500 or $1,200).
 */
export function money(amount: number, code: CurrencyCode = activeCurrency): string {
  const cfg = CURRENCY_MAP[code] ?? CURRENCY_MAP.INR;
  return `${cfg.symbol}${Math.round(amount).toLocaleString(cfg.locale)}`;
}

/**
 * Returns the current month start formatted as YYYY-MM-01.
 */
export function currentMonthStart(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

/**
 * Returns the current year start formatted as YYYY-01-01.
 */
export function currentYearStart(): string {
  const now = new Date();
  return `${now.getFullYear()}-01-01`;
}

/**
 * Date formatting and calculation utilities.
 */

/**
 * Checks if the given ISO date string belongs to the current calendar month and year.
 */
export function isThisMonth(date: string): boolean {
  const value = new Date(date);
  const now = new Date();
  return (
    value.getMonth() === now.getMonth() &&
    value.getFullYear() === now.getFullYear()
  );
}

/**
 * Checks if the given ISO date string belongs to the last 7 days (including today).
 */
export function isThisWeek(date: string): boolean {
  const value = new Date(date);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - 6);
  return value >= startOfWeek && value <= now;
}

/**
 * Checks if the given ISO date string belongs to the current calendar year.
 */
export function isThisYear(date: string): boolean {
  const value = new Date(date);
  const now = new Date();
  return value.getFullYear() === now.getFullYear();
}

/**
 * Formats an ISO date into relative labels ("Today", "Yesterday") or short date ("11 Nov").
 */
export function formatExpenseDate(isoDate: string): string {
  const date = new Date(isoDate);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Returns a time-of-day greeting string ("Good morning", "Good afternoon", "Good evening").
 */
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Formats the current month and year (e.g. "November 2026").
 */
export function monthLabel(): string {
  return new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

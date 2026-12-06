import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const THEME_KEY = "daily_budget_theme_mode";
const CURRENCY_KEY = "daily_budget_currency";

export type ThemeMode = "light" | "dark" | "auto";
export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY";

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage errors
  }
}

export async function loadThemePreference(): Promise<ThemeMode> {
  const val = await getItem(THEME_KEY);
  if (val === "light" || val === "dark" || val === "auto") return val;
  return "auto";
}

export async function saveThemePreference(mode: ThemeMode): Promise<void> {
  await setItem(THEME_KEY, mode);
}

export async function loadCurrencyPreference(): Promise<CurrencyCode> {
  const val = await getItem(CURRENCY_KEY);
  if (val === "INR" || val === "USD" || val === "EUR" || val === "GBP" || val === "JPY") {
    return val;
  }
  return "INR";
}

export async function saveCurrencyPreference(code: CurrencyCode): Promise<void> {
  await setItem(CURRENCY_KEY, code);
}

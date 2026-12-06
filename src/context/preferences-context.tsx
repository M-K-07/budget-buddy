import * as SecureStore from "expo-secure-store";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import { CURRENCY_MAP, type CurrencyCode } from "../constants/currencies";
import { setActiveCurrency } from "../utils/money";

export type ThemeMode = "light" | "dark" | "auto";

const THEME_KEY = "daily_budget_theme_mode";
const CURRENCY_KEY = "daily_budget_currency";

async function readPref(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writePref(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage errors
  }
}

export interface PreferencesContextType {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleDarkMode: () => void;
  isDarkMode: boolean;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  currencySymbol: string;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("auto");
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [savedTheme, savedCurrency] = await Promise.all([
        readPref(THEME_KEY),
        readPref(CURRENCY_KEY),
      ]);
      if (!mounted) return;
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "auto") {
        setThemeModeState(savedTheme);
      }
      if (savedCurrency && savedCurrency in CURRENCY_MAP) {
        const code = savedCurrency as CurrencyCode;
        setActiveCurrency(code);
        setCurrencyState(code);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const isDarkMode = useMemo(() => {
    if (themeMode === "dark") return true;
    if (themeMode === "light") return false;
    return systemScheme === "dark";
  }, [themeMode, systemScheme]);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    void writePref(THEME_KEY, mode);
  };

  const toggleDarkMode = () => {
    setThemeMode(isDarkMode ? "light" : "dark");
  };

  const setCurrency = (code: CurrencyCode) => {
    setActiveCurrency(code);
    setCurrencyState(code);
    void writePref(CURRENCY_KEY, code);
  };

  const currencySymbol = CURRENCY_MAP[currency]?.symbol ?? "₹";

  return (
    <PreferencesContext.Provider
      value={{
        themeMode,
        setThemeMode,
        toggleDarkMode,
        isDarkMode,
        currency,
        setCurrency,
        currencySymbol,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextType {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return ctx;
}

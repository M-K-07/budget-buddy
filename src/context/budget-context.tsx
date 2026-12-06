import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CURRENCY_MAP, type CurrencyCode } from "../constants/currencies";
import { THEME, type ThemeTokens } from "../constants/theme";
import { apiRequest } from "../lib/api-client";
import {
  validateBudgetAmount,
  validateTransactionInput,
} from "../schemas/budget";
import type {
  BudgetData,
  Expense,
  InsightsData,
  InsightsTimeframe,
  ModalType,
  ThemeMode,
  TransactionType,
} from "../types/budget";
import { isThisMonth } from "../utils/date";
import { computeInsights } from "../utils/insights";
import { currentMonthStart } from "../utils/money";
import { isIncomeTransaction, suggestCategory } from "../utils/transactions";
import { usePreferences } from "./preferences-context";

// ── Re-exports for backwards compatibility across all screens ──
export type {
  BudgetData,
  Expense,
  InsightsData,
  InsightsTimeframe,
  ModalType,
  ThemeMode,
  TransactionType,
} from "../types/budget";
export {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  EXPENSE_CATEGORIES,
  FALLBACK_COLORS,
  INCOME_CATEGORIES,
  INSIGHTS_COLORS,
} from "../constants/categories";
export { CURRENCIES, CURRENCY_MAP, type CurrencyCode } from "../constants/currencies";
export { THEME, type ThemeTokens } from "../constants/theme";
export {
  formatExpenseDate,
  getGreeting,
  isThisMonth,
  monthLabel,
} from "../utils/date";
export { computeInsights } from "../utils/insights";
export { currentMonthStart, money } from "../utils/money";
export { groupTransactionsByDate, isIncomeTransaction } from "../utils/transactions";

export interface BudgetContextType {
  // Auth
  isLoaded: boolean;
  isSignedIn: boolean | undefined;
  user: ReturnType<typeof useUser>["user"];
  signOut: () => Promise<void>;

  // Theme & Currency
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  currencySymbol: string;
  bgMain: string;
  bgCard: string;
  borderCard: string;
  textPrimary: string;
  textMuted: string;
  iconMuted: string;
  itemIconBg: string;
  itemIconColor: string;

  // Data
  data: BudgetData | null;
  isLoading: boolean;
  isSaving: boolean;
  formError: string | null;
  setFormError: (err: string | null) => void;
  refreshBudget: () => void;

  // Derived metrics
  currentMonthTransactions: Expense[];
  spent: number;
  received: number;
  totalAllowance: number;
  remaining: number;
  progress: number;
  insightsTimeframe: InsightsTimeframe;
  setInsightsTimeframe: (tf: InsightsTimeframe) => void;
  isLoadingYear: boolean;
  insightsData: InsightsData;

  // Modal state
  modalType: ModalType;
  editingExpenseId: string | null;
  budgetInput: string;
  setBudgetInput: (val: string) => void;
  transactionType: TransactionType;
  setTransactionType: (val: TransactionType) => void;
  expenseTitle: string;
  setExpenseTitle: (val: string) => void;
  expenseAmount: string;
  setExpenseAmount: (val: string) => void;
  expenseCategory: string;
  setExpenseCategory: (val: string, manual?: boolean) => void;
  nameInput: string;
  setNameInput: (val: string) => void;
  isUpdatingName: boolean;

  // Modal actions
  openAddTransaction: () => void;
  openEditTransaction: (item: Expense) => void;
  openEditBudget: () => void;
  openEditName: () => void;
  openCurrencyModal: () => void;
  openAllTransactions: () => void;
  closeModal: () => void;

  // Handlers
  handleSaveBudget: () => Promise<void>;
  handleAddTransaction: () => Promise<void>;
  handleUpdateTransaction: () => Promise<void>;
  handleDeleteTransaction: () => Promise<void>;
  handleSaveName: () => Promise<void>;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export function BudgetProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, getToken, signOut: clerkSignOut } = useAuth();
  const { user } = useUser();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const signOut = useCallback(async () => {
    await clerkSignOut();
    router.replace("/");
  }, [clerkSignOut]);
  const {
    themeMode,
    setThemeMode,
    toggleDarkMode,
    isDarkMode,
    currency,
    setCurrency,
    currencySymbol,
  } = usePreferences();

  // ── State ──
  const [data, setData] = useState<BudgetData | null>(null);
  const [yearExpenses, setYearExpenses] = useState<Expense[] | undefined>(undefined);
  const [yearBudget, setYearBudget] = useState<number | undefined>(undefined);
  const [yearBudgetMonths, setYearBudgetMonths] = useState<number | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingYear, setIsLoadingYear] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [insightsTimeframe, setInsightsTimeframe] = useState<InsightsTimeframe>("month");

  // ── Modal State ──
  const [modalType, setModalType] = useState<ModalType>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState("");
  const [transactionType, setTransactionType] = useState<TransactionType>("expense");
  const [expenseTitle, setExpenseTitleState] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategoryState] = useState<string>("Food");
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  const setExpenseCategory = (val: string, manual = true) => {
    if (manual) setCategoryManuallySet(true);
    setExpenseCategoryState(val);
  };

  const setExpenseTitle = (val: string) => {
    setExpenseTitleState(val);
    if (modalType === "add-transaction" && !categoryManuallySet) {
      const suggested = suggestCategory(val, transactionType);
      if (suggested) {
        setExpenseCategoryState(suggested);
      }
    }
  };

  // ── Theme tokens ──
  const themeTokens: ThemeTokens = isDarkMode ? THEME.dark : THEME.light;
  const {
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
    itemIconBg,
    itemIconColor,
  } = themeTokens;

  // ── Data Fetching ──
  const [fetchTick, setFetchTick] = useState(0);
  const refreshBudget = useCallback(() => setFetchTick((t) => t + 1), []);

  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    if (!hasLoadedOnceRef.current) {
      setIsLoading(true);
    }

    const run = async () => {
      try {
        const token = await getTokenRef.current();
        if (!token) throw new Error("Session could not be verified. Please sign in again.");

        const res = await apiRequest<{ budget: number | null; expenses: Expense[] }>(
          `/api/budget?month=${currentMonthStart()}`,
          token,
        );

        if (cancelled) return;
        if (res.budget !== null) {
          setData({
            budget: Number(res.budget),
            expenses: res.expenses.map((e) => ({
              ...e,
              amount: Number(e.amount),
              date: String(e.date),
              type: e.type || (isIncomeTransaction(e) ? "income" : "expense"),
            })),
          });
        } else {
          setData(null);
        }
        hasLoadedOnceRef.current = true;
      } catch (error) {
        if (!cancelled) {
          setFormError(error instanceof Error ? error.message : "Failed to load budget from Neon.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, fetchTick]);

  // Fetch yearly data when user selects Year view
  useEffect(() => {
    if (!isLoaded || !isSignedIn || insightsTimeframe !== "year") return;
    let cancelled = false;

    const run = async () => {
      setIsLoadingYear(true);
      try {
        const token = await getTokenRef.current();
        if (!token) return;
        const res = await apiRequest<{
          yearExpenses?: Expense[];
          yearBudget?: number;
          yearBudgetMonths?: number;
        }>(`/api/budget?month=${currentMonthStart()}&range=year`, token);

        if (cancelled) return;
        if (Array.isArray(res.yearExpenses)) {
          setYearExpenses(
            res.yearExpenses.map((e) => ({
              ...e,
              amount: Number(e.amount),
              date: String(e.date),
              type: e.type || (isIncomeTransaction(e) ? "income" : "expense"),
            })),
          );
        }
        if (typeof res.yearBudget === "number") {
          setYearBudget(Number(res.yearBudget));
        }
        if (typeof res.yearBudgetMonths === "number") {
          setYearBudgetMonths(Number(res.yearBudgetMonths));
        }
      } catch {
        // Fallback to current month data if year fetch fails
      } finally {
        if (!cancelled) setIsLoadingYear(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, insightsTimeframe, fetchTick]);

  // ── Derived Metrics ──
  const currentMonthTransactions = useMemo(
    () => data?.expenses.filter((item) => isThisMonth(item.date)) ?? [],
    [data],
  );

  const spent = useMemo(
    () =>
      currentMonthTransactions
        .filter((item) => !isIncomeTransaction(item))
        .reduce((sum, item) => sum + item.amount, 0),
    [currentMonthTransactions],
  );

  const received = useMemo(
    () =>
      currentMonthTransactions
        .filter((item) => isIncomeTransaction(item))
        .reduce((sum, item) => sum + item.amount, 0),
    [currentMonthTransactions],
  );

  const totalAllowance = (data?.budget ?? 0) + received;
  const remaining = Math.max(0, totalAllowance - spent);
  const progress = totalAllowance > 0 ? Math.min(1, spent / totalAllowance) : 0;

  const insightsData = useMemo(
    () => computeInsights(data, insightsTimeframe, yearExpenses, yearBudget, yearBudgetMonths),
    [data, insightsTimeframe, yearExpenses, yearBudget, yearBudgetMonths],
  );

  // ── Modal Actions ──
  const openAddTransaction = () => {
    setFormError(null);
    setTransactionType("expense");
    setExpenseTitleState("");
    setExpenseAmount("");
    setExpenseCategoryState("Food");
    setCategoryManuallySet(false);
    setModalType("add-transaction");
  };

  const openEditTransaction = (item: Expense) => {
    const isInc = isIncomeTransaction(item);
    setEditingExpenseId(item.id);
    setTransactionType(isInc ? "income" : "expense");
    setExpenseTitleState(item.title);
    setExpenseAmount(String(item.amount));
    setExpenseCategoryState(item.category || (isInc ? "Salary" : "Food"));
    setCategoryManuallySet(true);
    setFormError(null);
    setModalType("edit-transaction");
  };

  const openEditBudget = () => {
    setBudgetInput(data ? String(data.budget) : "");
    setFormError(null);
    setModalType("budget");
  };

  const openEditName = () => {
    setNameInput(user?.fullName || user?.firstName || "");
    setFormError(null);
    setModalType("edit-name");
  };

  const openCurrencyModal = () => {
    setFormError(null);
    setModalType("currency");
  };

  const openAllTransactions = () => {
    setFormError(null);
    setModalType("all-transactions");
  };

  const closeModal = () => {
    setModalType(null);
    setEditingExpenseId(null);
    setFormError(null);
  };

  // ── Handlers ──
  const handleSaveBudget = async () => {
    const validation = validateBudgetAmount(budgetInput);
    if (!validation.valid || !validation.value) {
      setFormError(validation.error ?? "Enter a valid budget amount.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication required.");

      await apiRequest("/api/budget", token, {
        method: "POST",
        body: JSON.stringify({ month: currentMonthStart(), budget: validation.value }),
      });

      setData((prev) => ({
        budget: validation.value!,
        expenses: prev?.expenses ?? [],
      }));
      setModalType(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to save budget.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTransaction = async () => {
    const validation = validateTransactionInput({
      title: expenseTitle,
      amount: expenseAmount,
      category: expenseCategory,
      type: transactionType,
    });

    if (!validation.valid || !validation.data) {
      setFormError(validation.error ?? "Invalid transaction details.");
      return;
    }

    setIsSaving(true);
    setFormError(null);

    const newTransaction: Expense = {
      id: `${Date.now()}`,
      title: validation.data.title,
      amount: validation.data.amount,
      category: validation.data.category,
      type: validation.data.type,
      date: new Date().toISOString(),
    };

    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication required.");

      await apiRequest("/api/expenses", token, {
        method: "POST",
        body: JSON.stringify({ ...newTransaction, month: currentMonthStart() }),
      });

      setData((prev) => (prev ? { ...prev, expenses: [newTransaction, ...prev.expenses] } : null));
      setYearExpenses((prev) => (prev ? [newTransaction, ...prev] : prev));
      setExpenseTitleState("");
      setExpenseAmount("");
      setModalType(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to save transaction.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTransaction = async () => {
    if (!editingExpenseId) return;

    const validation = validateTransactionInput({
      title: expenseTitle,
      amount: expenseAmount,
      category: expenseCategory,
      type: transactionType,
    });

    if (!validation.valid || !validation.data) {
      setFormError(validation.error ?? "Invalid transaction details.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication required.");

      await apiRequest("/api/expenses", token, {
        method: "PUT",
        body: JSON.stringify({
          id: editingExpenseId,
          title: validation.data.title,
          amount: validation.data.amount,
          category: validation.data.category,
          type: validation.data.type,
        }),
      });

      const applyUpdate = (list: Expense[]) =>
        list.map((item) =>
          item.id === editingExpenseId
            ? {
                ...item,
                title: validation.data!.title,
                amount: validation.data!.amount,
                category: validation.data!.category,
                type: validation.data!.type,
              }
            : item,
        );

      setData((prev) => (prev ? { ...prev, expenses: applyUpdate(prev.expenses) } : null));
      setYearExpenses((prev) => (prev ? applyUpdate(prev) : prev));

      setModalType(null);
      setEditingExpenseId(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to update transaction.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!editingExpenseId) return;
    setIsSaving(true);
    setFormError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication required.");

      await apiRequest(`/api/expenses?id=${encodeURIComponent(editingExpenseId)}`, token, {
        method: "DELETE",
      });

      setData((prev) =>
        prev
          ? {
              ...prev,
              expenses: prev.expenses.filter((item) => item.id !== editingExpenseId),
            }
          : null,
      );
      setYearExpenses((prev) =>
        prev ? prev.filter((item) => item.id !== editingExpenseId) : prev,
      );

      setModalType(null);
      setEditingExpenseId(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to delete transaction.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setFormError("Please enter your name.");
      return;
    }
    if (!user) {
      setFormError("User session not found.");
      return;
    }

    setIsUpdatingName(true);
    setFormError(null);
    try {
      const parts = trimmed.split(" ");
      const firstName = parts[0];
      const lastName = parts.slice(1).join(" ");
      await user.update({
        firstName,
        lastName: lastName || "",
      });
      setModalType(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to update name.");
    } finally {
      setIsUpdatingName(false);
    }
  };

  const value: BudgetContextType = {
    isLoaded,
    isSignedIn,
    user,
    signOut,
    themeMode,
    setThemeMode,
    isDarkMode,
    toggleDarkMode,
    currency,
    setCurrency,
    currencySymbol: currencySymbol || CURRENCY_MAP[currency]?.symbol || "₹",
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
    itemIconBg,
    itemIconColor,
    data,
    isLoading,
    isSaving,
    formError,
    setFormError,
    refreshBudget,
    currentMonthTransactions,
    spent,
    received,
    totalAllowance,
    remaining,
    progress,
    insightsTimeframe,
    setInsightsTimeframe,
    isLoadingYear,
    insightsData,
    modalType,
    editingExpenseId,
    budgetInput,
    setBudgetInput,
    transactionType,
    setTransactionType,
    expenseTitle,
    setExpenseTitle,
    expenseAmount,
    setExpenseAmount,
    expenseCategory,
    setExpenseCategory,
    nameInput,
    setNameInput,
    isUpdatingName,
    openAddTransaction,
    openEditTransaction,
    openEditBudget,
    openEditName,
    openCurrencyModal,
    openAllTransactions,
    closeModal,
    handleSaveBudget,
    handleAddTransaction,
    handleUpdateTransaction,
    handleDeleteTransaction,
    handleSaveName,
  };

  return <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>;
}

export function useBudget(): BudgetContextType {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error("useBudget must be used within a BudgetProvider");
  }
  return context;
}

import {
  cacheDirectory,
  EncodingType,
  getContentUriAsync,
  StorageAccessFramework,
  writeAsStringAsync,
} from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";
import * as Sharing from "expo-sharing";
import { Alert, Platform } from "react-native";
import { CURRENCY_MAP, type CurrencyCode } from "../constants/currencies";
import type { Expense } from "../types/budget";
import { monthLabel } from "./date";
import { isIncomeTransaction } from "./transactions";

/**
 * Builds a single unified CSV table with all transactions, followed by
 * the summary totals at the end of the sheet.
 */
export function buildCSV(
  transactions: Expense[],
  budget: number,
  spent: number,
  remaining: number,
  currency: CurrencyCode = "INR",
): string {
  const rows: string[][] = [
    ["Date", "Title", "Category", "Type", `Amount (${currency})`],
  ];

  for (const t of transactions) {
    const isInc = isIncomeTransaction(t);
    const cat = t.category ?? (isInc ? "Income" : "Other");
    rows.push([
      new Date(t.date).toLocaleDateString("en-IN"),
      t.title.replace(/"/g, '""'),
      cat,
      t.type ?? (isInc ? "income" : "expense"),
      isInc ? String(t.amount) : String(-t.amount),
    ]);
  }

  // Blank line separator before footer totals
  rows.push(["", "", "", "", ""]);
  rows.push(["", "TOTAL SPENT THIS MONTH", "", "", String(Math.round(spent))]);
  rows.push(["", "TOTAL MONTHLY BUDGET", "", "", String(Math.round(budget))]);
  rows.push(["", "REMAINING BALANCE", "", "", String(Math.round(remaining))]);

  return rows.map((r) => r.map((cell) => `"${cell}"`).join(",")).join("\n");
}

function getCsvFileName(): string {
  const safeMonth = monthLabel().replace(/ /g, "_");
  return `Daily_Budget_${safeMonth}.csv`;
}

/**
 * Opens the generated CSV in Google Sheets / Excel (or iOS share sheet / web download).
 */
export async function openCsvInSheets(
  transactions: Expense[],
  budget: number,
  spent: number,
  remaining: number,
  currency: CurrencyCode = "INR",
): Promise<void> {
  if (transactions.length === 0) {
    Alert.alert("No Data", "Add some transactions before opening in Sheets.");
    return;
  }

  const csvContent = buildCSV(transactions, budget, spent, remaining, currency);
  const fileName = getCsvFileName();

  if (Platform.OS === "web") {
    triggerWebDownload(csvContent, fileName);
    return;
  }

  const fileUri = `${cacheDirectory ?? ""}${fileName}`;
  await writeAsStringAsync(fileUri, csvContent, { encoding: EncodingType.UTF8 });

  if (Platform.OS === "android") {
    try {
      const contentUri = await getContentUriAsync(fileUri);
      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: contentUri,
        flags: 1,
        type: "text/csv",
      });
      return;
    } catch (intentErr) {
      console.warn("Intent open failed, falling back to share dialog:", intentErr);
    }
  }

  const isSharingAvailable = await Sharing.isAvailableAsync();
  if (isSharingAvailable) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "text/csv",
      dialogTitle: "Open with Google Sheets",
      UTI: "public.comma-separated-values-text",
    });
  }
}

/**
 * Downloads/saves the CSV file directly to the device (Downloads/Files on mobile, browser download on web).
 */
export async function downloadCsvFile(
  transactions: Expense[],
  budget: number,
  spent: number,
  remaining: number,
  currency: CurrencyCode = "INR",
): Promise<boolean> {
  if (transactions.length === 0) {
    Alert.alert("No Data", "Add some transactions before downloading.");
    return false;
  }

  const csvContent = buildCSV(transactions, budget, spent, remaining, currency);
  const fileName = getCsvFileName();

  if (Platform.OS === "web") {
    triggerWebDownload(csvContent, fileName);
    return true;
  }

  if (Platform.OS === "android") {
    const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permissions.granted) {
      return false;
    }
    const createdUri = await StorageAccessFramework.createFileAsync(
      permissions.directoryUri,
      fileName,
      "text/csv",
    );
    await writeAsStringAsync(createdUri, csvContent, { encoding: EncodingType.UTF8 });
    Alert.alert("Downloaded", `${fileName} saved to your selected folder.`);
    return true;
  }

  const fileUri = `${cacheDirectory ?? ""}${fileName}`;
  await writeAsStringAsync(fileUri, csvContent, { encoding: EncodingType.UTF8 });
  const isSharingAvailable = await Sharing.isAvailableAsync();
  if (isSharingAvailable) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "text/csv",
      dialogTitle: "Save CSV File",
      UTI: "public.comma-separated-values-text",
    });
    return true;
  }
  return false;
}

function triggerWebDownload(content: string, fileName: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

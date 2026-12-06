import { useIsFocused } from "expo-router";
import {
    ArrowDownLeft,
    Download,
    FileSpreadsheet,
    Moon,
    Sun,
    Tag,
} from "lucide-react-native";
import { useState } from "react";
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
    CATEGORY_COLORS,
    CATEGORY_ICONS,
    isIncomeTransaction,
    money,
    monthLabel,
    useBudget,
} from "../../context/budget-context";
import { downloadCsvFile, openCsvInSheets } from "../../utils/csv";

export default function SheetsScreen() {
  const isFocused = useIsFocused();
  const {
    data,
    spent,
    totalAllowance,
    remaining,
    currency,
    isDarkMode,
    toggleDarkMode,
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
  } = useBudget();

  const [isExporting, setIsExporting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const transactions = data?.expenses ?? [];
  const currentMonth = monthLabel();

  const handleOpenWithSheets = async () => {
    setIsExporting(true);
    try {
      await openCsvInSheets(transactions, totalAllowance, spent, remaining, currency);
    } catch {
      // User cancelled
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCsv = async () => {
    setIsDownloading(true);
    try {
      await downloadCsvFile(transactions, totalAllowance, spent, remaining, currency);
    } catch {
      // User cancelled
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <ScrollView
      className={`flex-1 ${bgMain}`}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(260)}>
        {/* Header */}
        <View className="mb-3 flex-row items-center justify-between">
          <View>
            <Text className={`text-2xl font-sf-bold tracking-tight ${textPrimary}`}>
              Sheets
            </Text>
            <Text className={`mt-0.5 text-xs font-sf-medium ${textMuted}`}>
              {currentMonth} • {transactions.length} record{transactions.length !== 1 ? "s" : ""}
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Toggle Dark Mode"
            className={`h-9 w-9 items-center justify-center rounded-full border ${borderCard} ${bgCard}`}
            onPress={toggleDarkMode}
          >
            {isDarkMode ? <Sun size={15} color={iconMuted} /> : <Moon size={15} color={iconMuted} />}
          </TouchableOpacity>
        </View>

        {/* Action Buttons Row: Open in Sheets & Download CSV */}
        <View className="mb-4 flex-row gap-2.5">
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenWithSheets}
            disabled={isExporting || transactions.length === 0}
            style={{
              backgroundColor: isDarkMode ? "rgba(16,185,129,0.15)" : "#ECFDF5",
              borderWidth: 1,
              borderColor: isDarkMode ? "rgba(16,185,129,0.3)" : "#A7F3D0",
              opacity: isExporting || transactions.length === 0 ? 0.5 : 1,
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-2.5"
          >
            <FileSpreadsheet
              size={15}
              color={isDarkMode ? "#34D399" : "#059669"}
              strokeWidth={2}
            />
            <Text
              style={{ color: isDarkMode ? "#34D399" : "#059669" }}
              className="text-xs font-sf-semibold"
            >
              {isExporting ? "Opening…" : "Open in Sheets"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleDownloadCsv}
            disabled={isDownloading || transactions.length === 0}
            style={{
              opacity: isDownloading || transactions.length === 0 ? 0.5 : 1,
            }}
            className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border ${borderCard} ${bgCard} py-2.5`}
          >
            <Download size={15} color={isDarkMode ? "#E4E4E7" : "#18181B"} strokeWidth={2} />
            <Text className={`text-xs font-sf-semibold ${textPrimary}`}>
              {isDownloading ? "Saving…" : "Download CSV"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Single Unified Table ── */}
        <View
          className={`overflow-hidden rounded-[24px] border ${borderCard} ${bgCard} shadow-sm`}
        >
          {/* Table Header Row */}
          <View
            style={{
              backgroundColor: isDarkMode ? "rgba(39,39,42,0.4)" : "rgba(244,244,245,0.7)",
              borderBottomWidth: 1,
              borderBottomColor: isDarkMode ? "#27272A" : "#E4E4E7",
            }}
            className="flex-row px-4 py-3"
          >
            <Text className={`w-20 text-[10px] font-sf-bold uppercase tracking-wider ${textMuted}`}>
              Date
            </Text>
            <Text
              className={`flex-1 px-1 text-[10px] font-sf-bold uppercase tracking-wider ${textMuted}`}
            >
              Title & Category
            </Text>
            <Text
              className={`w-24 text-right text-[10px] font-sf-bold uppercase tracking-wider ${textMuted}`}
            >
              Amount
            </Text>
          </View>

          {/* Table Data Rows */}
          {transactions.length === 0 ? (
            <View className="items-center py-12">
              <Text className={`text-sm font-sf-medium ${textPrimary}`}>
                No transactions yet
              </Text>
              <Text className={`mt-0.5 text-xs ${textMuted}`}>
                Add an expense or income to populate your sheet.
              </Text>
            </View>
          ) : (
            transactions.map((item, idx) => {
              const isInc = isIncomeTransaction(item);
              const category = item.category ?? (isInc ? "Income" : "Other");
              const IconComponent = CATEGORY_ICONS[category] ?? (isInc ? ArrowDownLeft : Tag);
              const categoryColor = CATEGORY_COLORS[category] ?? "#A1A1AA";
              const isLastRow = idx === transactions.length - 1;
              const isOddRow = idx % 2 === 1;

              return (
                <View
                  key={`sheet-tx-${item.id}-${idx}`}
                  style={{
                    backgroundColor: isOddRow
                      ? isDarkMode
                        ? "rgba(255,255,255,0.02)"
                        : "rgba(0,0,0,0.02)"
                      : "transparent",
                    borderBottomWidth: isLastRow ? 0 : 1,
                    borderBottomColor: isDarkMode ? "#27272A" : "#F4F4F5",
                  }}
                  className="flex-row items-center px-4 py-3"
                >
                  <Text className={`w-20 text-[11px] font-sf-medium ${textMuted}`}>
                    {new Date(item.date).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </Text>

                  <View className="flex-1 flex-row items-center gap-2 px-1">
                    <View
                      style={{
                        backgroundColor: isDarkMode ? "#27272A" : "#F4F4F5",
                      }}
                      className="h-6 w-6 items-center justify-center rounded-lg"
                    >
                      <IconComponent
                        size={11}
                        color={isInc ? "#10B981" : isDarkMode ? "#E4E4E7" : "#3F3F46"}
                        strokeWidth={2}
                      />
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className={`text-xs font-sf-medium ${textPrimary}`}
                      >
                        {item.title}
                      </Text>
                      <View className="mt-0.5 flex-row items-center gap-1.5">
                        <View
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: categoryColor }}
                        />
                        <Text className={`text-[10px] font-sf-medium ${textMuted}`}>
                          {category}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="w-24 items-end">
                    <Text
                      style={{
                        color: isInc
                          ? "#10B981"
                          : isDarkMode ? "#F87171" : "#EF4444",
                        fontSize: 12,
                        fontFamily: "SF-Pro-Bold",
                      }}
                    >
                      {isInc ? `+${money(item.amount)}` : `-${money(item.amount)}`}
                    </Text>
                  </View>
                </View>
              );
            })
          )}

          {/* ── Table Footer Totals ── */}
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: isDarkMode ? "#27272A" : "#E4E4E7",
              backgroundColor: isDarkMode ? "rgba(9,9,11,0.5)" : "#FAFAFA",
            }}
            className="gap-2.5 p-4"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-amber-500/80" />
                <Text className={`text-xs font-sf-medium ${textMuted}`}>
                  Total Spent this month
                </Text>
              </View>
              <Text className="text-xs font-sf-bold text-amber-500">
                -{money(spent)}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-indigo-500/80" />
                <Text className={`text-xs font-sf-medium ${textMuted}`}>
                  Total Monthly Budget
                </Text>
              </View>
              <Text className={`text-xs font-sf-bold ${textPrimary}`}>
                {money(totalAllowance)}
              </Text>
            </View>

            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? "#27272A" : "#E4E4E7",
              }}
              className="flex-row items-center justify-between pt-2.5"
            >
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-emerald-500" />
                <Text className={`text-xs font-sf-bold ${textPrimary}`}>
                  Remaining Balance
                </Text>
              </View>
              <Text className="text-sm font-sf-bold text-emerald-500">
                {money(remaining)}
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

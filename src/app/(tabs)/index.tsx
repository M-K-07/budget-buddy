import { useIsFocused } from "expo-router";
import {
    AlertCircle,
    ArrowDownLeft,
    ArrowUpRight,
    ChevronRight,
    LogOut,
    Moon,
    PencilLine,
    Plus,
    ReceiptText,
    Sun,
    Tag,
} from "lucide-react-native";
import { useEffect, useMemo } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, {
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import {
    CATEGORY_COLORS,
    CATEGORY_ICONS,
    getGreeting,
    groupTransactionsByDate,
    isIncomeTransaction,
    money,
    monthLabel,
    useBudget,
} from "../../context/budget-context";

export default function HomeScreen() {
  const isFocused = useIsFocused();
  const {
    data,
    spent,
    received,
    totalAllowance,
    remaining,
    progress,
    currentMonthTransactions,
    isDarkMode,
    toggleDarkMode,
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
    openAddTransaction,
    openEditTransaction,
    openEditBudget,
    openAllTransactions,
    signOut,
  } = useBudget();

  // Animated progress bar
  const progressValue = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%`,
  }));

  useEffect(() => {
    progressValue.value = withTiming(progress, { duration: 550 });
  }, [progress, progressValue]);

  const recentTransactions = useMemo(
    () => currentMonthTransactions.slice(0, 8),
    [currentMonthTransactions],
  );
  const groupedRecent = useMemo(
    () => groupTransactionsByDate(recentTransactions),
    [recentTransactions],
  );

  if (!data) return null;

  const extraSpent = Math.max(0, spent - data.budget);

  return (
    <ScrollView
      className={`flex-1 ${bgMain}`}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(260)}>
        {/* Header */}
        <View className="mb-5 flex-row items-center justify-between">
          <Text className={`text-2xl font-sf-bold tracking-tight ${textPrimary}`}>
            {getGreeting()}
          </Text>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Toggle Dark Mode"
              className={`h-10 w-10 items-center justify-center rounded-full border ${borderCard} ${bgCard}`}
              onPress={toggleDarkMode}
            >
              {isDarkMode ? <Sun size={17} color={iconMuted} /> : <Moon size={17} color={iconMuted} />}
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              className={`h-10 w-10 items-center justify-center rounded-full border ${borderCard} ${bgCard}`}
              onPress={() => void signOut()}
            >
              <LogOut size={17} color={iconMuted} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero Spending Card */}
        <View className={`rounded-[26px] border ${borderCard} ${bgCard} p-6 shadow-sm`}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-sf-semibold uppercase tracking-wider text-zinc-400">
              Left to spend
            </Text>
            <View
              className={`rounded-full px-2.5 py-1 ${
                isDarkMode ? "bg-zinc-800/80" : "bg-zinc-100"
              }`}
            >
              <Text className={`text-xs font-sf-medium ${textMuted}`}>{monthLabel()}</Text>
            </View>
          </View>

          <Text className={`mt-3 text-[38px] font-sf-bold tracking-tight ${textPrimary}`}>
            {money(remaining)}
          </Text>
          <Text className={`mt-0.5 text-xs font-sf-medium ${textMuted}`}>
            of {money(totalAllowance)} total available
            {received > 0 ? ` (${money(data.budget)} budget + ${money(received)} added)` : ""}
          </Text>

          {/* Minimal Progress Bar */}
          <View
            className={`mt-5 h-2 overflow-hidden rounded-full ${
              isDarkMode ? "bg-zinc-800/80" : "bg-zinc-100"
            }`}
          >
            <Animated.View
              style={progressStyle}
              className={`h-full rounded-full ${
                extraSpent > 0 ? "bg-red-500" : isDarkMode ? "bg-zinc-200" : "bg-zinc-800"
              }`}
            />
          </View>

          <View className="mt-2.5 flex-row justify-between">
            <Text className={`text-xs font-sf-medium ${textMuted}`}>{money(spent)} spent</Text>
            <Text className={`text-xs font-sf-semibold ${textPrimary}`}>
              {Math.round(progress * 100)}% used
            </Text>
          </View>
        </View>

        {/* Metrics row scrolls horizontally when optional metrics are shown. */}
        <ScrollView
          className="mt-3.5"
          contentContainerStyle={{ gap: 12 }}
          horizontal
          showsHorizontalScrollIndicator
        >
          <TouchableOpacity
            activeOpacity={0.85}
            className={`h-[78px] w-[138px] justify-between rounded-[22px] border ${borderCard} ${bgCard} p-3.5 shadow-sm`}
            onPress={openEditBudget}
          >
            <View className="flex-row items-center justify-between">
              <Text numberOfLines={1} className={`text-xs font-sf-medium ${textMuted}`}>Base budget</Text>
              <PencilLine size={13} color={iconMuted} strokeWidth={1.8} />
            </View>
            <Text numberOfLines={1} className={`text-lg font-sf-bold ${textPrimary}`}>{money(data.budget)}</Text>
          </TouchableOpacity>

          <View className={`h-[78px] w-[138px] justify-between rounded-[22px] border ${borderCard} ${bgCard} p-3.5 shadow-sm`}>
            <View className="flex-row items-center justify-between">
              <Text numberOfLines={1} className={`text-xs font-sf-medium ${textMuted}`}>Spent</Text>
              <ArrowUpRight size={14} color={iconMuted} strokeWidth={1.8} />
            </View>
            <Text numberOfLines={1} className={`text-lg font-sf-bold ${textPrimary}`}>{money(spent)}</Text>
          </View>

          {received > 0 ? (
            <View className={`h-[78px] w-[138px] justify-between rounded-[22px] border ${borderCard} ${bgCard} p-3.5 shadow-sm`}>
              <View className="flex-row items-center justify-between">
                <Text numberOfLines={1} className="text-xs font-sf-medium text-emerald-500">Added</Text>
                <ArrowDownLeft size={14} color="#10B981" strokeWidth={1.8} />
              </View>
              <Text numberOfLines={1} className="text-lg font-sf-bold text-emerald-500">+{money(received)}</Text>
            </View>
          ) : null}

          {extraSpent > 0 ? (
            <View
              style={{
                borderColor: isDarkMode ? "rgba(239,68,68,0.35)" : "#FECACA",
                backgroundColor: isDarkMode ? "rgba(239,68,68,0.1)" : "#FEF2F2",
              }}
              className="h-[78px] w-[138px] justify-between rounded-[22px] border p-3.5 shadow-sm"
            >
              <View className="flex-row items-center justify-between">
                <Text numberOfLines={1} className="text-xs font-sf-medium text-red-500">
                  Extra
                </Text>
                <AlertCircle size={14} color="#EF4444" strokeWidth={1.8} />
              </View>
              <Text numberOfLines={1} className="text-lg font-sf-bold text-red-500">
                +{money(extraSpent)}
              </Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Activity Header */}
        <View className="mt-6 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Text className={`text-lg font-sf-bold tracking-tight ${textPrimary}`}>
              Recent Activity
            </Text>
            {currentMonthTransactions.length > 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="View all transactions"
                onPress={openAllTransactions}
                className="flex-row items-center gap-0.5 px-1.5 py-0.5"
              >
                <Text className={`text-xs font-sf-medium ${textMuted}`}>
                  All ({currentMonthTransactions.length})
                </Text>
                <ChevronRight size={13} color={iconMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            className={`flex-row items-center gap-1 rounded-full px-3 py-1.5 ${
              isDarkMode ? "bg-white" : "bg-zinc-900"
            }`}
            onPress={openAddTransaction}
          >
            <Plus size={14} color={isDarkMode ? "#18181B" : "#FFFFFF"} strokeWidth={2.2} />
            <Text
              className={`text-xs font-sf-semibold ${
                isDarkMode ? "text-zinc-900" : "text-white"
              }`}
            >
              Add
            </Text>
          </TouchableOpacity>
        </View>

        {/* Grouped Activity List */}
        {recentTransactions.length === 0 ? (
          <View
            className={`mt-3 overflow-hidden rounded-[22px] border ${borderCard} ${bgCard} p-2 shadow-sm`}
          >
            <View className="items-center py-9">
              <View
                className={`mb-2.5 h-10 w-10 items-center justify-center rounded-xl ${
                  isDarkMode ? "bg-zinc-800/60" : "bg-zinc-100"
                }`}
              >
                <ReceiptText size={20} color={iconMuted} strokeWidth={1.8} />
              </View>
              <Text className={`font-sf-medium text-sm ${textPrimary}`}>No activity yet</Text>
              <Text className={`mt-0.5 text-xs ${textMuted}`}>
                Tap Add to log an expense or received money.
              </Text>
            </View>
          </View>
        ) : (
          <View className="mt-3 gap-3">
            {groupedRecent.map((group) => (
              <View key={group.label}>
                <Text
                  className={`mb-1.5 px-1 text-[11px] font-sf-semibold uppercase tracking-wider ${textMuted}`}
                >
                  {group.label}
                </Text>
                <View
                  className={`overflow-hidden rounded-[22px] border ${borderCard} ${bgCard} p-2 shadow-sm`}
                >
                  {group.items.map((item, index) => {
                    const isInc = isIncomeTransaction(item);
                    const category = item.category ?? (isInc ? "Income" : "Other");
                    const IconComponent = CATEGORY_ICONS[category] ?? (isInc ? ArrowDownLeft : Tag);
                    const catColor = CATEGORY_COLORS[category];
                    const isLast = index === group.items.length - 1;

                    return (
                      <TouchableOpacity
                        key={`tx-${item.id}-${index}`}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${item.title}`}
                        onPress={() => openEditTransaction(item)}
                        style={{
                          borderBottomWidth: isLast ? 0 : 1,
                          borderBottomColor: isDarkMode ? "#27272A" : "#F4F4F5",
                        }}
                        className="flex-row items-center gap-3 rounded-xl p-2.5"
                      >
                        <View
                          style={{
                            backgroundColor: catColor
                              ? `${catColor}18`
                              : isDarkMode ? "#27272A" : "#F4F4F5",
                          }}
                          className="h-9 w-9 items-center justify-center rounded-xl"
                        >
                          <IconComponent
                            size={15}
                            color={isInc ? "#10B981" : catColor ?? (isDarkMode ? "#E4E4E7" : "#3F3F46")}
                            strokeWidth={1.9}
                          />
                        </View>
                        <View className="flex-1">
                          <Text numberOfLines={1} className={`text-sm font-sf-medium ${textPrimary}`}>
                            {item.title}
                          </Text>
                          <Text className={`text-[11px] font-sf-medium ${textMuted}`}>
                            {category}
                          </Text>
                        </View>
                        <Text
                          className={`text-sm font-sf-semibold ${
                            isInc ? "text-emerald-500" : textPrimary
                          }`}
                        >
                          {isInc ? "+" : "-"}
                          {money(item.amount)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            {currentMonthTransactions.length > 8 ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={openAllTransactions}
                className={`items-center rounded-2xl border ${borderCard} ${bgCard} py-3`}
              >
                <Text className={`text-xs font-sf-semibold ${textPrimary}`}>
                  View all {currentMonthTransactions.length} transactions
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

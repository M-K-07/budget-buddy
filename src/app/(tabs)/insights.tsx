import { useIsFocused } from "expo-router";
import { Moon, Sun, Tag } from "lucide-react-native";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";
import {
  CATEGORY_ICONS,
  type InsightsTimeframe,
  money,
  useBudget,
} from "../../context/budget-context";

const TIMEFRAMES: { key: InsightsTimeframe; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

export default function InsightsScreen() {
  const isFocused = useIsFocused();
  const {
    insightsData,
    insightsTimeframe,
    setInsightsTimeframe,
    isLoadingYear,
    isDarkMode,
    toggleDarkMode,
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
  } = useBudget();

  const subtitle =
    insightsTimeframe === "week"
      ? "Last 7 days spending breakdown"
      : insightsTimeframe === "year"
        ? `${new Date().getFullYear()} yearly spending breakdown`
        : "This month's spending & category breakdown";

  const budgetLabel =
    insightsTimeframe === "week"
      ? "Weekly target"
      : insightsTimeframe === "year"
        ? "Yearly budget"
        : "Budget";

  return (
    <ScrollView
      className={`flex-1 ${bgMain}`}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(260)}>
        {/* Header */}
        <View className="mb-4 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className={`text-2xl font-sf-bold tracking-tight ${textPrimary}`}>
              Insights
            </Text>
            <Text className={`mt-0.5 text-xs font-sf-medium ${textMuted}`}>
              {subtitle}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Toggle Dark Mode"
            className={`h-10 w-10 items-center justify-center rounded-full border ${borderCard} ${bgCard}`}
            onPress={toggleDarkMode}
          >
            {isDarkMode ? <Sun size={17} color={iconMuted} /> : <Moon size={17} color={iconMuted} />}
          </TouchableOpacity>
        </View>

        {/* Week / Month / Year Segmented Control */}
        <View
          className={`mb-4 flex-row rounded-2xl border ${borderCard} ${
            isDarkMode ? "bg-[#14151B]" : "bg-zinc-100/80"
          } p-1`}
        >
          {TIMEFRAMES.map((tf) => {
            const active = insightsTimeframe === tf.key;
            return (
              <TouchableOpacity
                key={tf.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                activeOpacity={0.85}
                onPress={() => setInsightsTimeframe(tf.key)}
                style={{
                  backgroundColor: active
                    ? isDarkMode ? "#27272A" : "#FFFFFF"
                    : "transparent",
                }}
                className="flex-1 items-center justify-center rounded-xl py-2"
              >
                <Text
                  style={{
                    color: active
                      ? isDarkMode ? "#FFFFFF" : "#18181B"
                      : isDarkMode ? "#71717A" : "#71717A",
                  }}
                  className="text-xs font-sf-semibold"
                >
                  {tf.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Donut Chart & Spending Summary Card */}
        <View className={`rounded-[26px] border ${borderCard} ${bgCard} p-5 shadow-sm`}>
          <View className="mb-1 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Text className={`text-sm font-sf-bold ${textPrimary}`}>Spending Overview</Text>
              {insightsTimeframe === "year" && isLoadingYear ? (
                <ActivityIndicator size="small" color={iconMuted} />
              ) : null}
            </View>
            <View
              className={`rounded-full px-2.5 py-1 ${
                isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
              }`}
            >
              <Text className={`text-xs font-sf-semibold ${textMuted}`}>
                {insightsData.pct}% of budget
              </Text>
            </View>
          </View>

          {/* Donut / Pie Chart */}
          <View className="items-center justify-center py-3">
            <View
              style={{
                width: 220,
                height: 220,
                position: "relative",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Svg width={220} height={220} viewBox="0 0 220 220">
                <Circle
                  cx="110"
                  cy="110"
                  r="74"
                  stroke={isDarkMode ? "#202129" : "#F1F1EF"}
                  strokeWidth="14"
                  fill="none"
                />

                {insightsData.slices.length > 0 && (
                  <G transform="rotate(-90 110 110)">
                    {insightsData.slices.map((slice) => (
                      <Circle
                        key={slice.name}
                        cx="110"
                        cy="110"
                        r="74"
                        stroke={slice.color}
                        strokeWidth="14"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                        strokeLinecap={insightsData.slices.length === 1 ? "round" : "butt"}
                        fill="none"
                      />
                    ))}
                  </G>
                )}
              </Svg>

              <View
                style={{
                  position: "absolute",
                  width: 112,
                  alignItems: "center",
                  justifyContent: "center",
                }}
                pointerEvents="none"
              >
                <Text className="text-[9px] font-sf-semibold uppercase tracking-wide text-zinc-400">
                  Spent
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className={`mt-0.5 text-xl font-sf-bold tracking-tight ${textPrimary}`}
                >
                  {money(insightsData.total)}
                </Text>
                <Text className={`mt-0.5 text-[9px] font-sf-medium ${textMuted}`}>
                  {insightsData.pct}% of budget
                </Text>
              </View>
            </View>
          </View>

          {/* Budget Progress & Essential Stats Footer */}
          <View className={`mt-2 border-t ${isDarkMode ? "border-zinc-800/60" : "border-zinc-100"} pt-3.5`}>
            <View className="mb-2 flex-row items-center justify-between">
              <Text className={`text-xs font-sf-medium ${textMuted}`}>
                {budgetLabel}: {money(insightsData.budget)}
              </Text>
              <Text
                className={`text-xs font-sf-semibold ${
                  insightsData.budget > 0 && insightsData.total > insightsData.budget
                    ? "text-rose-500"
                    : textMuted
                }`}
              >
                {insightsData.budget > 0 && insightsData.total > insightsData.budget
                  ? `${money(insightsData.total - insightsData.budget)} over`
                  : `${money(insightsData.remaining)} left`}
              </Text>
            </View>

            <View
              className={`h-1.5 overflow-hidden rounded-full ${
                isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
              }`}
            >
              <View
                className={`h-full rounded-full ${
                  insightsData.pct >= 100
                    ? "bg-rose-500"
                    : isDarkMode
                    ? "bg-zinc-200"
                    : "bg-zinc-900"
                }`}
                style={{ width: `${Math.min(100, insightsData.pct)}%` }}
              />
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        <View className="mb-2 mt-5 flex-row items-center justify-between">
          <Text className={`text-base font-sf-bold ${textPrimary}`}>By Category</Text>
          <Text className={`text-xs ${textMuted}`}>
            {insightsData.categories.length} {insightsData.categories.length === 1 ? "category" : "categories"}
          </Text>
        </View>

        <View
          className={`overflow-hidden rounded-[24px] border ${borderCard} ${bgCard} p-3.5 shadow-sm`}
        >
          {insightsData.categories.length === 0 ? (
            <View className="items-center py-7">
              <Text className={`text-sm font-sf-medium ${textPrimary}`}>No expenses found</Text>
              <Text className={`mt-0.5 text-xs ${textMuted}`}>
                Log an expense to see your category insights.
              </Text>
            </View>
          ) : (
            insightsData.categories.map((cat, idx) => {
              const Icon = CATEGORY_ICONS[cat.name] ?? Tag;
              const isLast = idx === insightsData.categories.length - 1;

              return (
                <View
                  key={`cat-${cat.name}-${idx}`}
                  style={{
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: isDarkMode ? "#27272A" : "#F4F4F5",
                  }}
                  className="py-3"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2.5">
                      <View
                        style={{ backgroundColor: `${cat.color}20` }}
                        className="h-8 w-8 items-center justify-center rounded-xl"
                      >
                        <Icon size={15} color={cat.color} strokeWidth={2} />
                      </View>
                      <Text className={`text-sm font-sf-medium ${textPrimary}`}>{cat.name}</Text>
                    </View>
                    <View className="flex-row items-center gap-2.5">
                      <Text className={`text-sm font-sf-semibold ${textPrimary}`}>
                        {money(cat.amount)}
                      </Text>
                      <View
                        style={{ backgroundColor: isDarkMode ? "#27272A" : "#F4F4F5" }}
                        className="min-w-[38px] items-center rounded-full px-2 py-0.5"
                      >
                        <Text className={`text-xs font-sf-semibold ${textMuted}`}>
                          {cat.pct}%
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View
                    className={`mt-2.5 h-1.5 overflow-hidden rounded-full ${
                      isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                    }`}
                  >
                    <View
                      className="h-full rounded-full"
                      style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

import { useIsFocused } from "expo-router";
import {
    ChevronRight,
    Coins,
    Download,
    LogOut,
    Monitor,
    Moon,
    PencilLine,
    Sun,
} from "lucide-react-native";
import { useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
    CURRENCY_MAP,
    money,
    type ThemeMode,
    useBudget,
} from "../../context/budget-context";
import { downloadCsvFile } from "../../utils/csv";

const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "auto", label: "Auto" },
];

export default function MoreScreen() {
  const isFocused = useIsFocused();
  const {
    user,
    data,
    spent,
    totalAllowance,
    remaining,
    themeMode,
    setThemeMode,
    isDarkMode,
    toggleDarkMode,
    currency,
    currencySymbol,
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
    itemIconColor,
    openEditBudget,
    openEditName,
    openCurrencyModal,
    signOut,
  } = useBudget();

  const [isDownloading, setIsDownloading] = useState(false);

  const handleExportCsv = async () => {
    setIsDownloading(true);
    try {
      await downloadCsvFile(
        data?.expenses ?? [],
        totalAllowance,
        spent,
        remaining,
        currency,
      );
    } catch {
      // User cancelled
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <ScrollView
      className={`flex-1 ${bgMain}`}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(260)}>
        {/* Header */}
        <View className="mb-4 flex-row items-center justify-between">
          <View>
            <Text className={`text-2xl font-sf-bold tracking-tight ${textPrimary}`}>
              More
            </Text>
            <Text className={`mt-0.5 text-xs font-sf-medium ${textMuted}`}>
              Account & preferences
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

        {/* Account Profile Card with Name Editing */}
        <View className={`rounded-[26px] border ${borderCard} ${bgCard} p-5 shadow-sm`}>
          <View className="flex-row items-center gap-4">
            {user?.imageUrl ? (
              <Image
                source={{ uri: user.imageUrl }}
                style={{ width: 56, height: 56, borderRadius: 28 }}
              />
            ) : (
              <View
                className={`h-14 w-14 items-center justify-center rounded-full ${
                  isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                }`}
              >
                <Text className={`text-xl font-sf-bold ${textPrimary}`}>
                  {(user?.firstName?.[0] || user?.fullName?.[0] || "U").toUpperCase()}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <View className="flex-row items-center justify-between">
                <Text numberOfLines={1} className={`flex-1 text-lg font-sf-bold ${textPrimary}`}>
                  {user?.fullName || user?.firstName || "Budget User"}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Edit name"
                  onPress={openEditName}
                  className={`ml-2 flex-row items-center gap-1 rounded-full px-2.5 py-1 ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  <PencilLine size={12} color={iconMuted} strokeWidth={2} />
                  <Text className={`text-[11px] font-sf-medium ${textMuted}`}>Edit</Text>
                </TouchableOpacity>
              </View>
              <Text numberOfLines={1} className={`mt-0.5 text-xs font-sf-medium ${textMuted}`}>
                {user?.primaryEmailAddress?.emailAddress || "Signed in with Clerk"}
              </Text>
            </View>
          </View>
        </View>

        {/* Essential Settings Section */}
        <View className="mt-5">
          <Text className={`mb-2 px-1 text-xs font-sf-semibold uppercase tracking-wider ${textMuted}`}>
            Settings
          </Text>

          <View
            className={`overflow-hidden rounded-[24px] border ${borderCard} ${bgCard} shadow-sm`}
          >
            {/* Monthly Budget */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={openEditBudget}
              className={`flex-row items-center justify-between p-4 ${
                isDarkMode ? "border-b border-zinc-800/40" : "border-b border-zinc-100"
              }`}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  <Text className={`text-base font-sf-bold ${textPrimary}`}>{currencySymbol}</Text>
                </View>
                <View>
                  <Text className={`text-sm font-sf-medium ${textPrimary}`}>Monthly Budget</Text>
                  <Text className={`text-xs ${textMuted}`}>Target limit for spending</Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2">
                <Text className={`text-sm font-sf-bold ${textPrimary}`}>
                  {data ? money(data.budget) : "Not set"}
                </Text>
                <PencilLine size={13} color={iconMuted} />
              </View>
            </TouchableOpacity>

            {/* Currency Selector */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={openCurrencyModal}
              className={`flex-row items-center justify-between p-4 ${
                isDarkMode ? "border-b border-zinc-800/40" : "border-b border-zinc-100"
              }`}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  <Coins size={16} color={itemIconColor} strokeWidth={1.8} />
                </View>
                <View>
                  <Text className={`text-sm font-sf-medium ${textPrimary}`}>Currency</Text>
                  <Text className={`text-xs ${textMuted}`}>
                    {CURRENCY_MAP[currency]?.name ?? "Indian Rupee"}
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View
                  className={`rounded-full px-2.5 py-1 ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  <Text className={`text-xs font-sf-semibold ${textPrimary}`}>
                    {currency} ({currencySymbol})
                  </Text>
                </View>
                <ChevronRight size={15} color={iconMuted} />
              </View>
            </TouchableOpacity>

            {/* Appearance: Light / Dark / Auto */}
            <View
              className={`p-4 ${
                isDarkMode ? "border-b border-zinc-800/40" : "border-b border-zinc-100"
              }`}
            >
              <View className="mb-3 flex-row items-center gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  {themeMode === "auto" ? (
                    <Monitor size={16} color={itemIconColor} strokeWidth={1.8} />
                  ) : isDarkMode ? (
                    <Moon size={16} color={itemIconColor} strokeWidth={1.8} />
                  ) : (
                    <Sun size={16} color={itemIconColor} strokeWidth={1.8} />
                  )}
                </View>
                <View>
                  <Text className={`text-sm font-sf-medium ${textPrimary}`}>Appearance</Text>
                  <Text className={`text-xs ${textMuted}`}>Light, dark, or match system</Text>
                </View>
              </View>

              <View
                className={`flex-row rounded-xl border ${borderCard} ${
                  isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-100/70"
                } p-1`}
              >
                {THEME_OPTIONS.map((opt) => {
                  const active = themeMode === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setThemeMode(opt.key)}
                      style={{
                        backgroundColor: active
                          ? isDarkMode ? "#27272A" : "#FFFFFF"
                          : "transparent",
                      }}
                      className="flex-1 items-center rounded-lg py-1.5"
                    >
                      <Text
                        style={{
                          color: active
                            ? isDarkMode ? "#FFFFFF" : "#18181B"
                            : isDarkMode ? "#71717A" : "#71717A",
                        }}
                        className="text-xs font-sf-semibold"
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Export / Download CSV */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleExportCsv}
              disabled={isDownloading}
              className={`flex-row items-center justify-between p-4 ${
                isDarkMode ? "border-b border-zinc-800/40" : "border-b border-zinc-100"
              }`}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                >
                  <Download size={16} color={itemIconColor} strokeWidth={1.8} />
                </View>
                <View>
                  <Text className={`text-sm font-sf-medium ${textPrimary}`}>
                    {isDownloading ? "Downloading CSV…" : "Download CSV"}
                  </Text>
                  <Text className={`text-xs ${textMuted}`}>
                    Save this month&apos;s sheet to device
                  </Text>
                </View>
              </View>
              <ChevronRight size={16} color={iconMuted} />
            </TouchableOpacity>

            {/* Sign Out */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => void signOut()}
              className="flex-row items-center justify-between p-4"
            >
              <View className="flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-red-500/10">
                  <LogOut size={16} color="#EF4444" strokeWidth={1.8} />
                </View>
                <View>
                  <Text className="text-sm font-sf-medium text-red-500">Sign Out</Text>
                  <Text className={`text-xs ${textMuted}`}>Log out of this device</Text>
                </View>
              </View>
              <ChevronRight size={16} color={iconMuted} />
            </TouchableOpacity>
          </View>

          <Text className={`mt-6 text-center text-[11px] font-sf-medium ${textMuted}`}>
            Daily Budget • Secured by Clerk
          </Text>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

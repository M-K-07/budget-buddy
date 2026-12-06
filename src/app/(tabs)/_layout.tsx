import { router, Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
    ArrowDownLeft,
    ArrowUpRight,
    Check,
    FileSpreadsheet,
    Home,
    LogOut,
    MoreHorizontal,
    PieChart,
    Search,
    Tag,
    Trash2,
    User,
    X,
} from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    BudgetProvider,
    CATEGORY_COLORS,
    CATEGORY_ICONS,
    CURRENCIES,
    EXPENSE_CATEGORIES,
    groupTransactionsByDate,
    INCOME_CATEGORIES,
    isIncomeTransaction,
    money,
    useBudget,
} from "../../context/budget-context";

function TabLayoutContent() {
  const {
    isLoaded,
    isSignedIn,
    data,
    isLoading,
    isSaving,
    isDarkMode,
    currency,
    setCurrency,
    currencySymbol,
    bgMain,
    bgCard,
    borderCard,
    textPrimary,
    textMuted,
    iconMuted,
    currentMonthTransactions,
    modalType,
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
    openEditTransaction,
    closeModal,
    handleSaveBudget,
    handleAddTransaction,
    handleUpdateTransaction,
    handleDeleteTransaction,
    handleSaveName,
    formError,
    setFormError,
    signOut,
  } = useBudget();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("All");

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentMonthTransactions.filter((t) => {
      const cat = t.category ?? (isIncomeTransaction(t) ? "Income" : "Other");
      const matchesCat = filterCategory === "All" || cat === filterCategory;
      const matchesQuery =
        !q || t.title.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [currentMonthTransactions, searchQuery, filterCategory]);

  const groupedFiltered = useMemo(
    () => groupTransactionsByDate(filteredTransactions),
    [filteredTransactions],
  );

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.replace("/sign-in" as any);
    }
  }, [isLoaded, isSignedIn]);

  const themeProgress = useSharedValue(isDarkMode ? 1 : 0);
  const veilOpacity = useSharedValue(0);
  const prevThemeColor = useSharedValue(isDarkMode ? "#0C0D10" : "#FBFBFA");
  const firstThemeMount = useRef(true);

  useEffect(() => {
    themeProgress.value = withTiming(isDarkMode ? 1 : 0, { duration: 320 });
    if (firstThemeMount.current) {
      firstThemeMount.current = false;
      return;
    }
    prevThemeColor.value = isDarkMode ? "#FBFBFA" : "#0C0D10";
    veilOpacity.value = 0.55;
    veilOpacity.value = withTiming(0, { duration: 360 });
  }, [isDarkMode, themeProgress, veilOpacity, prevThemeColor]);

  const animatedThemeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(themeProgress.value, [0, 1], ["#FBFBFA", "#0C0D10"]),
  }));

  const themeVeilStyle = useAnimatedStyle(() => ({
    backgroundColor: prevThemeColor.value,
    opacity: veilOpacity.value,
  }));

  return (
    <Animated.View style={[{ flex: 1 }, animatedThemeStyle]}>
    <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: "shift",
          sceneStyle: {
            backgroundColor: isDarkMode ? "#0C0D10" : "#FBFBFA",
          },
          tabBarStyle: {
            height: 68,
            backgroundColor: isDarkMode ? "#14151B" : "#FFFFFF",
            borderTopColor: isDarkMode ? "rgba(39, 39, 42, 0.8)" : "rgba(228, 228, 231, 0.6)",
            borderTopWidth: 1,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarActiveTintColor: isDarkMode ? "#FFFFFF" : "#18181B",
          tabBarInactiveTintColor: isDarkMode ? "#71717A" : "#A1A1AA",
          tabBarLabelStyle: {
            fontSize: 10,
            fontFamily: "SF-Pro-Medium",
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, focused }) => (
              <Home size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
            ),
          }}
        />
        <Tabs.Screen
          name="insights"
          options={{
            title: "Insights",
            tabBarIcon: ({ color, focused }) => (
              <PieChart size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
            ),
          }}
        />
        <Tabs.Screen
          name="sheets"
          options={{
            title: "Sheets",
            tabBarIcon: ({ color, focused }) => (
              <FileSpreadsheet size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: "More",
            tabBarIcon: ({ color, focused }) => (
              <MoreHorizontal size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
            ),
          }}
        />
      </Tabs>

      {/* Auth / Loading Overlay (keeps Tabs navigator mounted until Stack navigates) */}
      {!isLoaded || !isSignedIn || isLoading ? (
        <View
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 40 }}
          className={`items-center justify-center ${bgMain}`}
        >
          <ActivityIndicator color={isDarkMode ? "#E4E4E7" : "#18181B"} />
        </View>
      ) : !data ? (
        /* Onboarding Overlay (if no budget configured yet) */
        <View
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 40 }}
          className={bgMain}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="flex-1 justify-center px-6"
          >
            <View className={`rounded-[30px] border ${borderCard} ${bgCard} p-7 shadow-sm`}>
              <View
                style={{ backgroundColor: isDarkMode ? "#27272A" : "#F4F4F5" }}
                className="h-12 w-12 items-center justify-center rounded-2xl"
              >
                <Text className={`text-xl font-sf-bold ${textPrimary}`}>{currencySymbol}</Text>
              </View>

              <Text className={`mt-5 text-2xl font-sf-bold tracking-tight ${textPrimary}`}>
                Set your monthly budget
              </Text>
              <Text className={`mt-1.5 text-xs font-sf-medium ${textMuted}`}>
                How much would you like to spend this month? You can change this at any time.
              </Text>

              <View
                className={`mt-6 flex-row items-center rounded-2xl border ${borderCard} ${bgCard} px-4 shadow-sm`}
              >
                <Text className={`text-xl font-sf-semibold ${textMuted}`}>{currencySymbol}</Text>
                <TextInput
                  accessibilityLabel="Monthly budget amount"
                  className={`h-14 flex-1 pl-3 text-xl font-sf-semibold ${textPrimary}`}
                  style={{ textAlignVertical: "center", paddingVertical: 0 }}
                  keyboardType="decimal-pad"
                  onChangeText={(val) => {
                    setBudgetInput(val);
                    setFormError(null);
                  }}
                  placeholder="15,000"
                  placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                  returnKeyType="done"
                  value={budgetInput}
                />
              </View>

              {formError ? (
                <Text accessibilityLiveRegion="polite" className="mt-3 text-sm font-sf-medium text-red-500">
                  {formError}
                </Text>
              ) : null}

              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.88}
                style={{
                  backgroundColor: isDarkMode ? "#FFFFFF" : "#18181B",
                  height: 52,
                  marginTop: 24,
                  borderRadius: 16,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: isSaving ? 0.7 : 1,
                }}
                disabled={isSaving}
                onPress={handleSaveBudget}
              >
                {isSaving ? (
                  <ActivityIndicator color={isDarkMode ? "#18181B" : "#FFFFFF"} />
                ) : (
                  <Text
                    style={{ color: isDarkMode ? "#18181B" : "#FFFFFF" }}
                    className="text-base font-sf-semibold"
                  >
                    Start tracking
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                className="mt-5 flex-row items-center justify-center gap-1.5 py-2"
                onPress={() => void signOut()}
              >
                <LogOut size={15} color={iconMuted} strokeWidth={1.8} />
                <Text className={`text-sm font-sf-medium ${textMuted}`}>Sign out</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      ) : null}

      {/* Shared Unified Modal */}
      <Modal
        animationType="slide"
        onRequestClose={closeModal}
        transparent
        visible={modalType !== null}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityLabel="Close form"
            className="flex-1"
            onPress={closeModal}
          />
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View
              className={`rounded-t-[28px] border-t ${borderCard} ${
                isDarkMode ? "bg-[#14151B]" : "bg-white"
              } px-6 pb-9 pt-5 shadow-xl`}
            >
              <View className="mb-5 flex-row items-center justify-between">
                <Text className={`text-xl font-sf-bold ${textPrimary}`}>
                  {modalType === "edit-name"
                    ? "Edit Name"
                    : modalType === "budget"
                      ? "Monthly Budget"
                      : modalType === "currency"
                        ? "Select Currency"
                        : modalType === "all-transactions"
                          ? "All Transactions"
                          : modalType === "edit-transaction"
                            ? "Edit Entry"
                            : "New Entry"}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  className={`h-8 w-8 items-center justify-center rounded-full ${
                    isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                  }`}
                  onPress={closeModal}
                >
                  <X size={16} color={iconMuted} strokeWidth={2} />
                </TouchableOpacity>
              </View>

              {modalType === "all-transactions" ? (
                <View style={{ maxHeight: 460 }}>
                  <View
                    className={`mb-3 flex-row items-center rounded-2xl border ${borderCard} ${
                      isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50"
                    } px-3.5`}
                  >
                    <Search size={16} color={iconMuted} />
                    <TextInput
                      accessibilityLabel="Search transactions"
                      className={`h-12 flex-1 pl-2.5 text-sm font-sf-medium ${textPrimary}`}
                      style={{ textAlignVertical: "center", paddingVertical: 0 }}
                      onChangeText={setSearchQuery}
                      placeholder="Search by title or category..."
                      placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                      value={searchQuery}
                    />
                    {searchQuery ? (
                      <TouchableOpacity onPress={() => setSearchQuery("")}>
                        <X size={14} color={iconMuted} />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-3"
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {["All", ...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES.filter((c) => c !== "Other")].map(
                      (cat) => {
                        const active = filterCategory === cat;
                        return (
                          <TouchableOpacity
                            key={`filter-${cat}`}
                            onPress={() => setFilterCategory(cat)}
                            style={{
                              backgroundColor: active
                                ? isDarkMode ? "#FFFFFF" : "#18181B"
                                : isDarkMode ? "#0C0D10" : "#F4F4F5",
                            }}
                            className="rounded-full px-3 py-1.5"
                          >
                            <Text
                              style={{
                                color: active
                                  ? isDarkMode ? "#18181B" : "#FFFFFF"
                                  : isDarkMode ? "#A1A1AA" : "#52525B",
                              }}
                              className="text-xs font-sf-semibold"
                            >
                              {cat}
                            </Text>
                          </TouchableOpacity>
                        );
                      },
                    )}
                  </ScrollView>

                  <ScrollView showsVerticalScrollIndicator={false}>
                    {groupedFiltered.length === 0 ? (
                      <View className="items-center py-10">
                        <Text className={`text-sm font-sf-medium ${textMuted}`}>
                          No matching transactions
                        </Text>
                      </View>
                    ) : (
                      <View className="gap-3 pb-4">
                        {groupedFiltered.map((group) => (
                          <View key={`all-${group.label}`}>
                            <Text
                              className={`mb-1 px-1 text-[10px] font-sf-semibold uppercase tracking-wider ${textMuted}`}
                            >
                              {group.label}
                            </Text>
                            <View
                              className={`overflow-hidden rounded-2xl border ${borderCard} ${
                                isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50/70"
                              } p-1.5`}
                            >
                              {group.items.map((item, idx) => {
                                const isInc = isIncomeTransaction(item);
                                const category = item.category ?? (isInc ? "Income" : "Other");
                                const IconComponent =
                                  CATEGORY_ICONS[category] ?? (isInc ? ArrowDownLeft : Tag);
                                const catColor = CATEGORY_COLORS[category];
                                const isLast = idx === group.items.length - 1;
                                return (
                                  <TouchableOpacity
                                    key={`all-tx-${item.id}-${idx}`}
                                    onPress={() => openEditTransaction(item)}
                                    style={{
                                      borderBottomWidth: isLast ? 0 : 1,
                                      borderBottomColor: isDarkMode ? "#27272A" : "#E4E4E7",
                                    }}
                                    className="flex-row items-center gap-3 p-2.5"
                                  >
                                    <View
                                      style={{
                                        backgroundColor: catColor
                                          ? `${catColor}18`
                                          : isDarkMode ? "#27272A" : "#E4E4E7",
                                      }}
                                      className="h-8 w-8 items-center justify-center rounded-xl"
                                    >
                                      <IconComponent
                                        size={14}
                                        color={
                                          isInc
                                            ? "#10B981"
                                            : catColor ?? (isDarkMode ? "#E4E4E7" : "#3F3F46")
                                        }
                                      />
                                    </View>
                                    <View className="flex-1">
                                      <Text
                                        numberOfLines={1}
                                        className={`text-sm font-sf-medium ${textPrimary}`}
                                      >
                                        {item.title}
                                      </Text>
                                      <Text className={`text-[11px] ${textMuted}`}>{category}</Text>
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
                      </View>
                    )}
                  </ScrollView>
                </View>
              ) : modalType === "currency" ? (
                <View className="gap-2">
                  {CURRENCIES.map((c) => {
                    const selected = currency === c.code;
                    return (
                      <TouchableOpacity
                        key={c.code}
                        activeOpacity={0.75}
                        onPress={() => {
                          setCurrency(c.code);
                          closeModal();
                        }}
                        style={{
                          backgroundColor: selected
                            ? isDarkMode ? "#27272A" : "#F4F4F5"
                            : "transparent",
                          borderColor: isDarkMode ? "#27272A" : "#E4E4E7",
                        }}
                        className="flex-row items-center justify-between rounded-2xl border px-4 py-3"
                      >
                        <View className="flex-row items-center gap-3">
                          <View
                            className={`h-9 w-9 items-center justify-center rounded-xl ${
                              isDarkMode ? "bg-zinc-800" : "bg-zinc-100"
                            }`}
                          >
                            <Text className={`text-base font-sf-bold ${textPrimary}`}>
                              {c.symbol}
                            </Text>
                          </View>
                          <View>
                            <Text className={`text-sm font-sf-semibold ${textPrimary}`}>
                              {c.code}
                            </Text>
                            <Text className={`text-xs ${textMuted}`}>{c.name}</Text>
                          </View>
                        </View>
                        {selected ? (
                          <Check size={18} color={isDarkMode ? "#FFFFFF" : "#18181B"} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <>
                  {modalType === "edit-name" ? (
                    <View
                      className={`flex-row items-center rounded-2xl border ${borderCard} ${
                        isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50"
                      } px-4`}
                    >
                      <User size={18} color={isDarkMode ? "#71717A" : "#A1A1AA"} strokeWidth={1.8} />
                      <TextInput
                        accessibilityLabel="Your full name"
                        className={`h-14 flex-1 pl-2 text-base font-sf-semibold ${textPrimary}`}
                        style={{ textAlignVertical: "center", paddingVertical: 0 }}
                        onChangeText={(val) => {
                          setNameInput(val);
                          setFormError(null);
                        }}
                        placeholder="Enter full name"
                        placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                        returnKeyType="done"
                        value={nameInput}
                        autoFocus
                      />
                    </View>
                  ) : modalType === "budget" ? (
                    <View
                      className={`flex-row items-center rounded-2xl border ${borderCard} ${
                        isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50"
                      } px-4`}
                    >
                      <Text className={`text-lg font-sf-semibold ${textMuted}`}>{currencySymbol}</Text>
                      <TextInput
                        accessibilityLabel="Monthly budget amount"
                        className={`h-14 flex-1 pl-2 text-base font-sf-semibold ${textPrimary}`}
                        style={{ textAlignVertical: "center", paddingVertical: 0 }}
                        keyboardType="decimal-pad"
                        onChangeText={(val) => {
                          setBudgetInput(val);
                          setFormError(null);
                        }}
                        placeholder="Monthly budget"
                        placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                        returnKeyType="done"
                        value={budgetInput}
                      />
                    </View>
                  ) : (
                    <>
                      {/* Expense vs Income Toggle */}
                      <View
                        className={`mb-3.5 flex-row rounded-2xl border ${borderCard} ${
                          isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-100/70"
                        } p-1`}
                      >
                        <TouchableOpacity
                          activeOpacity={0.8}
                          style={{
                            backgroundColor:
                              transactionType === "expense"
                                ? isDarkMode ? "#27272A" : "#FFFFFF"
                                : "transparent",
                          }}
                          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
                          onPress={() => {
                            setTransactionType("expense");
                            setExpenseCategory("Food", false);
                          }}
                        >
                          <ArrowUpRight
                            size={14}
                            color={
                              transactionType === "expense"
                                ? isDarkMode ? "#FFFFFF" : "#18181B"
                                : iconMuted
                            }
                            strokeWidth={2}
                          />
                          <Text
                            style={{
                              color:
                                transactionType === "expense"
                                  ? isDarkMode ? "#FFFFFF" : "#18181B"
                                  : isDarkMode ? "#71717A" : "#A1A1AA",
                            }}
                            className="text-xs font-sf-semibold"
                          >
                            Expense
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          style={{
                            backgroundColor:
                              transactionType === "income"
                                ? isDarkMode ? "#27272A" : "#FFFFFF"
                                : "transparent",
                          }}
                          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
                          onPress={() => {
                            setTransactionType("income");
                            setExpenseCategory("Salary", false);
                          }}
                        >
                          <ArrowDownLeft
                            size={14}
                            color={transactionType === "income" ? "#10B981" : iconMuted}
                            strokeWidth={2}
                          />
                          <Text
                            style={{
                              color:
                                transactionType === "income"
                                  ? "#10B981"
                                  : isDarkMode ? "#71717A" : "#A1A1AA",
                            }}
                            className="text-xs font-sf-semibold"
                          >
                            Received Money
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View className="gap-2.5">
                        <TextInput
                          accessibilityLabel="Transaction title"
                          className={`h-14 rounded-2xl border ${borderCard} ${
                            isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50"
                          } px-4 text-sm font-sf-medium ${textPrimary}`}
                          style={{ textAlignVertical: "center", paddingVertical: 0 }}
                          onChangeText={(val) => {
                            setExpenseTitle(val);
                            setFormError(null);
                          }}
                          placeholder={
                            transactionType === "income"
                              ? "Received for (e.g. Salary, Freelance)"
                              : "Spent on (e.g. Milk packet, Bus fare)"
                          }
                          placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                          value={expenseTitle}
                        />

                        <View
                          className={`flex-row items-center rounded-2xl border ${borderCard} ${
                            isDarkMode ? "bg-[#0C0D10]" : "bg-zinc-50"
                          } px-4`}
                        >
                          <Text className={`text-base font-sf-semibold ${textMuted}`}>
                            {currencySymbol}
                          </Text>
                          <TextInput
                            accessibilityLabel="Amount"
                            className={`h-14 flex-1 pl-2 text-sm font-sf-semibold ${textPrimary}`}
                            style={{ textAlignVertical: "center", paddingVertical: 0 }}
                            keyboardType="decimal-pad"
                            onChangeText={(val) => {
                              setExpenseAmount(val);
                              setFormError(null);
                            }}
                            placeholder="0.00"
                            placeholderTextColor={isDarkMode ? "#52525B" : "#A1A1AA"}
                            value={expenseAmount}
                          />
                        </View>
                      </View>

                      {/* Category Pills */}
                      <View className="mt-3.5 flex-row flex-wrap gap-2">
                        {(transactionType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(
                          (cat) => {
                            const Icon = CATEGORY_ICONS[cat] ?? Tag;
                            const selected = expenseCategory === cat;
                            return (
                              <TouchableOpacity
                                key={`pill-${transactionType}-${cat}`}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                style={{
                                  backgroundColor: selected
                                    ? isDarkMode ? "#FFFFFF" : "#18181B"
                                    : isDarkMode ? "#0C0D10" : "#F9F9F8",
                                  borderWidth: selected ? 0 : 1,
                                  borderColor: isDarkMode ? "#27272A" : "#E4E4E7",
                                }}
                                className="flex-row items-center gap-1.5 rounded-full px-3 py-2"
                                onPress={() => setExpenseCategory(cat, true)}
                              >
                                <Icon
                                  size={13}
                                  color={
                                    selected
                                      ? isDarkMode ? "#18181B" : "#FFFFFF"
                                      : isDarkMode ? "#A1A1AA" : "#71717A"
                                  }
                                  strokeWidth={1.8}
                                />
                                <Text
                                  style={{
                                    color: selected
                                      ? isDarkMode ? "#18181B" : "#FFFFFF"
                                      : isDarkMode ? "#A1A1AA" : "#52525B",
                                  }}
                                  className="text-xs font-sf-medium"
                                >
                                  {cat}
                                </Text>
                              </TouchableOpacity>
                            );
                          },
                        )}
                      </View>
                    </>
                  )}

                  {formError ? (
                    <Text
                      accessibilityLiveRegion="polite"
                      className="mt-3 text-sm font-sf-medium text-red-500"
                    >
                      {formError}
                    </Text>
                  ) : null}

                  <TouchableOpacity
                    accessibilityRole="button"
                    activeOpacity={0.88}
                    style={{
                      backgroundColor: isDarkMode ? "#FFFFFF" : "#18181B",
                      height: 52,
                      marginTop: 20,
                      borderRadius: 16,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: isSaving || isUpdatingName ? 0.7 : 1,
                    }}
                    disabled={isSaving || isUpdatingName}
                    onPress={
                      modalType === "edit-name"
                        ? handleSaveName
                        : modalType === "budget"
                          ? handleSaveBudget
                          : modalType === "edit-transaction"
                            ? handleUpdateTransaction
                            : handleAddTransaction
                    }
                  >
                    {isSaving || isUpdatingName ? (
                      <ActivityIndicator color={isDarkMode ? "#18181B" : "#FFFFFF"} />
                    ) : (
                      <Text
                        style={{ color: isDarkMode ? "#18181B" : "#FFFFFF" }}
                        className="text-base font-sf-semibold"
                      >
                        {modalType === "edit-name"
                          ? "Save Name"
                          : modalType === "budget"
                            ? "Save Budget"
                            : modalType === "edit-transaction"
                              ? "Update Entry"
                              : transactionType === "income"
                                ? "Add Received Money"
                                : "Save Expense"}
                      </Text>
                    )}
                  </TouchableOpacity>

                  {modalType === "edit-transaction" ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Delete this transaction"
                      className="mt-3 flex-row items-center justify-center gap-1.5 py-2.5"
                      disabled={isSaving}
                      onPress={handleDeleteTransaction}
                    >
                      <Trash2 size={14} color="#EF4444" strokeWidth={1.8} />
                      <Text className="text-sm font-sf-medium text-red-500">Delete Entry</Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 99 }, themeVeilStyle]}
    />
    </Animated.View>
  );
}

export default function TabLayout() {
  return (
    <BudgetProvider>
      <TabLayoutContent />
    </BudgetProvider>
  );
}

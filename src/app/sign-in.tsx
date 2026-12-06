import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import { useAuth, useSignIn, useSignUp } from "@clerk/expo";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Moon, Sun } from "lucide-react-native";
import { THEME } from "../constants/theme";
import { usePreferences } from "../context/preferences-context";

type AuthMode = "sign-in" | "sign-up";
type AuthStep =
  | "form"
  | "sign-up-code"
  | "sign-in-code"
  | "forgot-email"
  | "forgot-code"
  | "forgot-new-password";
type MfaStrategy = "email_code" | "totp";

const RESEND_COOLDOWN_SECONDS = 30;

function getErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) return error;
  if (error && typeof error === "object") {
    const clerkError = error as {
      longMessage?: unknown;
      message?: unknown;
      errors?: { longMessage?: unknown; message?: unknown }[];
    };
    const candidates = [
      clerkError.longMessage,
      clerkError.message,
      ...(Array.isArray(clerkError.errors)
        ? clerkError.errors.flatMap((item) => [item.longMessage, item.message])
        : []),
    ];
    const message = candidates.find(
      (candidate): candidate is string => typeof candidate === "string" && candidate.trim().length > 0,
    );
    if (message) return message;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return "Clerk could not complete sign-in. Check your credentials and try again.";
}

export default function Index() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, fetchStatus: signInFetchStatus } = useSignIn();
  const { signUp, fetchStatus: signUpFetchStatus } = useSignUp();
  const { isDarkMode, toggleDarkMode } = usePreferences();

  const tokens = isDarkMode ? THEME.dark : THEME.light;
  const { bgMain, bgCard, borderCard, textPrimary, textMuted, iconMuted } = tokens;

  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [step, setStep] = useState<AuthStep>("form");
  const [mfaStrategy, setMfaStrategy] = useState<MfaStrategy>("email_code");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const isBusy =
    isSubmitting || signInFetchStatus === "fetching" || signUpFetchStatus === "fetching";

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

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

  const showError = (error: unknown) => {
    setFormError(getErrorMessage(error));
  };

  const finishSignIn = async () => {
    const { error } = await signIn.finalize();
    if (error) showError(error);
  };

  const finishSignUp = async () => {
    const { error } = await signUp.finalize();
    if (error) showError(error);
  };

  const handleSubmit = async () => {
    setFormError(null);
    if (!emailAddress.trim() || !password) {
      setFormError("Enter your email address and password to continue.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (mode === "sign-up") {
        const { error } = await signUp.password({ emailAddress: emailAddress.trim(), password });
        if (error) {
          showError(error);
          return;
        }

        if (signUp.status === "complete") {
          await finishSignUp();
          return;
        }

        const { error: sendCodeError } = await signUp.verifications.sendEmailCode();
        if (sendCodeError) {
          showError(sendCodeError);
          return;
        }
        setResendSeconds(RESEND_COOLDOWN_SECONDS);
        setStep("sign-up-code");
      } else {
        const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
        if (error) {
          showError(error);
          return;
        }

        if (signIn.status === "complete") {
          await finishSignIn();
          return;
        }

        if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
          const factors = signIn.supportedSecondFactors;
          const emailFactor = factors.find((factor) => factor.strategy === "email_code");
          const totpFactor = factors.find((factor) => factor.strategy === "totp");

          if (emailFactor) {
            const { error: sendCodeError } = await signIn.mfa.sendEmailCode();
            if (sendCodeError) {
              showError(sendCodeError);
              return;
            }
            setMfaStrategy("email_code");
            setResendSeconds(RESEND_COOLDOWN_SECONDS);
            setStep("sign-in-code");
          } else if (totpFactor) {
            setMfaStrategy("totp");
            setStep("sign-in-code");
          } else {
            setFormError("This account needs a verification method this sign-in form does not support.");
          }
          return;
        }

        setFormError("Sign-in needs another step. Check the Clerk sign-in methods enabled for this app.");
      }
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendResetCode = async () => {
    setFormError(null);
    if (!emailAddress.trim()) {
      setFormError("Enter your email address to reset your password.");
      return;
    }
    setIsSubmitting(true);
    try {
      const { error: createError } = await signIn.create({ identifier: emailAddress.trim() });
      if (createError) {
        showError(createError);
        return;
      }
      const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
      if (sendError) {
        showError(sendError);
        return;
      }
      setVerificationCode("");
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
      setStep("forgot-code");
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async () => {
    setFormError(null);
    if (!verificationCode.trim()) {
      setFormError("Enter the verification code to continue.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (step === "sign-up-code") {
        const { error } = await signUp.verifications.verifyEmailCode({ code: verificationCode.trim() });
        if (error) {
          showError(error);
          return;
        }
        if (signUp.status === "complete") {
          await finishSignUp();
        } else {
          setFormError("Your sign-up still needs more information. Check your Clerk sign-up settings.");
        }
      } else if (step === "forgot-code") {
        const { error } = await signIn.resetPasswordEmailCode.verifyCode({
          code: verificationCode.trim(),
        });
        if (error) {
          showError(error);
          return;
        }
        if (signIn.status === "needs_new_password") {
          setNewPassword("");
          setStep("forgot-new-password");
        } else if (signIn.status === "complete") {
          await finishSignIn();
        } else {
          setFormError("Could not verify reset code. Please try again.");
        }
      } else {
        const result =
          mfaStrategy === "email_code"
            ? await signIn.mfa.verifyEmailCode({ code: verificationCode.trim() })
            : await signIn.mfa.verifyTOTP({ code: verificationCode.trim() });
        if (result.error) {
          showError(result.error);
          return;
        }
        if (signIn.status === "complete") {
          await finishSignIn();
        } else {
          setFormError("The verification is incomplete. Please check the code and try again.");
        }
      }
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitNewPassword = async () => {
    setFormError(null);
    if (!newPassword || newPassword.length < 8) {
      setFormError("Enter a new password (at least 8 characters).");
      return;
    }
    setIsSubmitting(true);
    try {
      const { error } = await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
      });
      if (error) {
        showError(error);
        return;
      }
      if (signIn.status === "complete") {
        await finishSignIn();
      } else {
        setFormError("Password updated, but sign-in could not be finalized. Try signing in.");
      }
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (resendSeconds > 0 || isBusy) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (step === "sign-up-code") {
        const { error } = await signUp.verifications.sendEmailCode();
        if (error) {
          showError(error);
          return;
        }
      } else if (step === "sign-in-code" && mfaStrategy === "email_code") {
        const { error } = await signIn.mfa.sendEmailCode();
        if (error) {
          showError(error);
          return;
        }
      } else if (step === "forgot-code") {
        const { error } = await signIn.resetPasswordEmailCode.sendCode();
        if (error) {
          showError(error);
          return;
        }
      }
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeMode = (nextMode: AuthMode) => {
    signIn.reset();
    signUp.reset();
    setMode(nextMode);
    setStep("form");
    setVerificationCode("");
    setNewPassword("");
    setResendSeconds(0);
    setFormError(null);
  };

  const resetToSignIn = () => {
    signIn.reset();
    setStep("form");
    setVerificationCode("");
    setNewPassword("");
    setResendSeconds(0);
    setFormError(null);
  };

  const canResend =
    step === "sign-up-code" ||
    step === "forgot-code" ||
    (step === "sign-in-code" && mfaStrategy === "email_code");

  const heading =
    step === "sign-up-code"
      ? "Verify your email"
      : step === "forgot-email"
        ? "Reset password"
        : step === "forgot-code"
          ? "Check your email"
          : step === "forgot-new-password"
            ? "Create new password"
            : "Daily Budget";

  const subheading =
    step === "sign-up-code"
      ? `Enter the code we sent to ${emailAddress.trim()}`
      : step === "sign-in-code"
        ? mfaStrategy === "email_code"
          ? `Enter the sign-in code we sent to ${emailAddress.trim()}`
          : "Enter the code from your authenticator app"
        : step === "forgot-email"
          ? "Enter your account email and we'll send a reset code."
          : step === "forgot-code"
            ? `Enter the 6-digit reset code sent to ${emailAddress.trim()}`
            : step === "forgot-new-password"
              ? "Choose a strong new password for your account."
              : mode === "sign-in"
                ? "Sign in to continue to your budget dashboard."
                : "Create your account and start tracking every rupee.";

  const ctaLabel =
    step === "sign-up-code"
      ? "Verify email"
      : step === "sign-in-code" || step === "forgot-code"
        ? "Verify code"
        : step === "forgot-email"
          ? "Send reset code"
          : step === "forgot-new-password"
            ? "Update password"
            : mode === "sign-in"
              ? "Sign in"
              : "Create account";

  const onPrimaryPress =
    step === "form"
      ? handleSubmit
      : step === "forgot-email"
        ? handleSendResetCode
        : step === "forgot-new-password"
          ? handleSubmitNewPassword
          : handleVerify;

  return (
    <Animated.View style={[{ flex: 1 }, animatedThemeStyle]}>
    <SafeAreaView className="flex-1">
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="flex-row justify-end px-5 pt-2">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Toggle Dark Mode"
            className={`h-10 w-10 items-center justify-center rounded-full border ${borderCard} ${bgCard}`}
            onPress={toggleDarkMode}
          >
            {isDarkMode ? <Sun size={17} color={iconMuted} /> : <Moon size={17} color={iconMuted} />}
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full self-center px-5 py-6 sm:max-w-md">
            <View className="mb-7 items-center">
              <Image
                source={require("../../assets/images/logo.png")}
                className="h-20 w-20"
                resizeMode="contain"
              />
              <Text className={`mt-3 text-center text-3xl font-sf-bold tracking-tight ${textPrimary}`}>
                {heading}
              </Text>
              <Text className={`mt-2 text-center text-sm font-sf ${textMuted}`}>
                {subheading}
              </Text>
            </View>

            {step === "form" ? (
              <View className="gap-3.5">
                <TextInput
                  accessibilityLabel="Email address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  className={`h-14 rounded-2xl border ${borderCard} ${bgCard} px-4 text-base ${textPrimary}`}
                  style={{ textAlignVertical: "center", paddingVertical: 0 }}
                  keyboardType="email-address"
                  onChangeText={setEmailAddress}
                  placeholder="Email address"
                  placeholderTextColor={isDarkMode ? "#52525B" : "#71717A"}
                  textContentType="emailAddress"
                  value={emailAddress}
                />
                <TextInput
                  accessibilityLabel="Password"
                  autoCapitalize="none"
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                  className={`h-14 rounded-2xl border ${borderCard} ${bgCard} px-4 text-base ${textPrimary}`}
                  style={{ textAlignVertical: "center", paddingVertical: 0 }}
                  onChangeText={setPassword}
                  onSubmitEditing={handleSubmit}
                  placeholder="Password"
                  placeholderTextColor={isDarkMode ? "#52525B" : "#71717A"}
                  returnKeyType="done"
                  secureTextEntry
                  textContentType={mode === "sign-up" ? "newPassword" : "password"}
                  value={password}
                />

                {mode === "sign-in" ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    className="self-end py-1"
                    disabled={isBusy}
                    onPress={() => {
                      setFormError(null);
                      setStep("forgot-email");
                    }}
                  >
                    <Text className={`text-xs font-sf-semibold ${textMuted}`}>
                      Forgot password?
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : step === "forgot-email" ? (
              <TextInput
                accessibilityLabel="Email address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                className={`h-14 rounded-2xl border ${borderCard} ${bgCard} px-4 text-base ${textPrimary}`}
                style={{ textAlignVertical: "center", paddingVertical: 0 }}
                keyboardType="email-address"
                onChangeText={setEmailAddress}
                onSubmitEditing={handleSendResetCode}
                placeholder="Email address"
                placeholderTextColor={isDarkMode ? "#52525B" : "#71717A"}
                returnKeyType="done"
                textContentType="emailAddress"
                value={emailAddress}
              />
            ) : step === "forgot-new-password" ? (
              <TextInput
                accessibilityLabel="New password"
                autoCapitalize="none"
                autoComplete="new-password"
                className={`h-14 rounded-2xl border ${borderCard} ${bgCard} px-4 text-base ${textPrimary}`}
                style={{ textAlignVertical: "center", paddingVertical: 0 }}
                onChangeText={setNewPassword}
                onSubmitEditing={handleSubmitNewPassword}
                placeholder="New password (min 8 characters)"
                placeholderTextColor={isDarkMode ? "#52525B" : "#71717A"}
                returnKeyType="done"
                secureTextEntry
                textContentType="newPassword"
                value={newPassword}
              />
            ) : (
              <View>
                <TextInput
                  accessibilityLabel="Verification code"
                  autoCapitalize="none"
                  autoComplete="one-time-code"
                  className={`h-14 rounded-2xl border ${borderCard} ${bgCard} px-4 text-center text-xl tracking-[6px] ${textPrimary}`}
                  style={{ textAlignVertical: "center", paddingVertical: 0 }}
                  keyboardType="number-pad"
                  onChangeText={setVerificationCode}
                  onSubmitEditing={handleVerify}
                  placeholder="Verification code"
                  placeholderTextColor={isDarkMode ? "#52525B" : "#71717A"}
                  returnKeyType="done"
                  textContentType="oneTimeCode"
                  value={verificationCode}
                />

                {canResend ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={resendSeconds > 0 || isBusy}
                    onPress={handleResendCode}
                    className="mt-3 items-center py-1"
                  >
                    <Text className={`text-xs font-sf-semibold ${textMuted}`}>
                      {resendSeconds > 0
                        ? `Resend code in ${resendSeconds}s`
                        : "Didn't receive a code? Resend"}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            {formError ? (
              <Text accessibilityLiveRegion="polite" className="mt-4 text-center text-sm text-red-500">
                {formError}
              </Text>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.85}
              style={{
                backgroundColor: isDarkMode ? "#FFFFFF" : "#18181B",
                opacity: !isLoaded || isBusy ? 0.7 : 1,
              }}
              className="mt-5 h-[54px] items-center justify-center rounded-2xl"
              disabled={!isLoaded || isBusy}
              onPress={onPrimaryPress}
            >
              {isBusy || !isLoaded ? (
                <ActivityIndicator color={isDarkMode ? "#18181B" : "#FFFFFF"} />
              ) : (
                <Text
                  style={{ color: isDarkMode ? "#18181B" : "#FFFFFF" }}
                  className="text-base font-sf-bold"
                >
                  {ctaLabel}
                </Text>
              )}
            </TouchableOpacity>

            {step === "form" ? (
              <TouchableOpacity
                accessibilityRole="button"
                className="mt-5 items-center py-3"
                disabled={isBusy}
                onPress={() => changeMode(mode === "sign-in" ? "sign-up" : "sign-in")}
              >
                <Text className={`text-sm font-sf-medium ${textMuted}`}>
                  {mode === "sign-in"
                    ? "New to Daily Budget? Create an account"
                    : "Already have an account? Sign in"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                className="mt-5 items-center py-3"
                disabled={isBusy}
                onPress={resetToSignIn}
              >
                <Text className={`text-sm font-sf-medium ${textMuted}`}>Back to sign in</Text>
              </TouchableOpacity>
            )}

            <Text className={`mt-4 text-center text-[11px] font-sf-medium ${textMuted}`}>
              Secured by Clerk
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 99 }, themeVeilStyle]}
    />
    </Animated.View>
  );
}

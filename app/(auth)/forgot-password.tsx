import { AuthWelcomeHeader } from "@/components/auth/AuthWelcomeHeader";
import { DemoModeBanner } from "@/components/license";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/auth";
import {
  PASSWORD_RESET_LIMIT_CODE,
  formatPasswordResetRetryTime,
} from "@/lib/auth/passwordResetLimit";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { resetPassword } = useAuth();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const initialEmail = Array.isArray(params.email) ? params.email[0] : params.email;

  const [email, setEmail] = useState(initialEmail ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");

  const handleSend = async () => {
    setError("");
    setEmailError("");

    if (!email || !isValidEmail(email)) {
      setEmailError(t("auth.invalidEmail"));
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email);
      Alert.alert(t("common.success"), t("auth.resetEmailSent"), [
        {
          text: t("common.ok"),
          onPress: () => router.back(),
        },
      ]);
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : undefined;
      const retryAt =
        err && typeof err === "object" && "retryAt" in err
          ? Number((err as { retryAt?: number }).retryAt)
          : NaN;
      if (code === "auth/invalid-email") {
        setEmailError(t("auth.invalidEmail"));
      } else if (code === PASSWORD_RESET_LIMIT_CODE && Number.isFinite(retryAt)) {
        setError(
          t("auth.resetEmailTooManyAt", {
            time: formatPasswordResetRetryTime(retryAt, i18n.language),
          })
        );
      } else if (code === "auth/too-many-requests") {
        setError(t("auth.resetEmailTooMany"));
      } else if (code === "auth/network-request-failed") {
        setError(t("auth.networkError"));
      } else {
        setError(t("auth.resetEmailFailed"));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white dark:bg-slate-950">
      <SafeAreaView edges={["top"]} className="bg-white dark:bg-slate-950">
        <DemoModeBanner />
      </SafeAreaView>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="w-full px-6 py-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            className="mb-6 h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <Ionicons name="chevron-back" size={24} color="#0f172a" />
          </TouchableOpacity>

          <AuthWelcomeHeader
            title={t("auth.forgotPasswordTitle")}
            subtitle={t("auth.forgotPasswordSubtitle")}
          />

          {error ? (
            <View className="mb-4 rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
              <Text className="text-center text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : null}

          <View className="mb-6 w-full">
            <Input
              label={t("auth.email")}
              icon="mail"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setEmailError("");
              }}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Button
              label={t("auth.sendResetEmail")}
              onPress={handleSend}
              loading={loading}
              disabled={loading}
              className="mb-5"
              size="lg"
            />

            <View className="flex-row items-center justify-center">
              <TouchableOpacity onPress={() => router.back()}>
                <Text className="font-semibold text-orange-600 dark:text-orange-400">
                  {t("auth.signInButton")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

import { Button } from "@/components/ui/Button";
import { ScreenHeader } from "@/components/ui/Header";
import { Input } from "@/components/ui/Input";
import { isEmailPasswordUser } from "@/lib/auth/authProviders";
import { useAuth } from "@/context/auth";
import { auth } from "@/lib/firebase";
import {
  getUserProfile,
  resolveDisplayEmail,
  updateUserProfile,
} from "@/lib/firestore/repositories/userProfile";
import { useFocusEffect, useRouter } from "expo-router";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateEmail,
  updateProfile,
} from "firebase/auth";
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const firebaseUser = auth.currentUser;
  const canUpdateAuthEmail = useMemo(
    () => Boolean(firebaseUser && !user?.isGuest && isEmailPasswordUser(firebaseUser)),
    [firebaseUser, user?.isGuest]
  );
  const authEmail = user?.isGuest ? "" : (user?.email?.trim() ?? "");
  const originalContactEmail = resolveDisplayEmail(user?.email, user?.contactEmail);
  const authEmailChanged =
    canUpdateAuthEmail && authEmail.length > 0 && email.trim() !== authEmail;

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProfile = async () => {
        if (!user) {
          if (active) setLoadingProfile(false);
          return;
        }

        setLoadingProfile(true);
        try {
          const profile = await getUserProfile(user.uid);
          if (!active) return;

          setName(
            user.displayName?.trim() ||
              resolveDisplayEmail(user.email, profile.contactEmail).split("@")[0] ||
              ""
          );
          setEmail(
            resolveDisplayEmail(user.email, profile.contactEmail) ||
              (user.isGuest ? "" : user.email ?? "")
          );
          setPhone(profile.phone);
          setCurrentPassword("");
        } finally {
          if (active) setLoadingProfile(false);
        }
      };

      void loadProfile();

      return () => {
        active = false;
      };
    }, [user])
  );

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      Alert.alert(t("common.error"), t("settings.editProfile.nameRequired"));
      return;
    }

    if (!trimmedEmail) {
      Alert.alert(t("common.error"), t("settings.editProfile.invalidEmail"));
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      Alert.alert(t("common.error"), t("settings.editProfile.invalidEmail"));
      return;
    }

    if (authEmailChanged && !currentPassword.trim()) {
      Alert.alert(
        t("common.error"),
        t("settings.editProfile.emailPasswordRequired")
      );
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert(t("common.error"), t("settings.editProfile.notSignedIn"));
      return;
    }

    setSaving(true);
    try {
      if (authEmailChanged && currentUser.email) {
        const credential = EmailAuthProvider.credential(
          currentUser.email,
          currentPassword
        );
        await reauthenticateWithCredential(currentUser, credential);
        await updateEmail(currentUser, trimmedEmail);
      }

      const currentDisplayName = currentUser.displayName?.trim() ?? "";
      if (trimmedName !== currentDisplayName) {
        await updateProfile(currentUser, { displayName: trimmedName });
      }

      await updateUserProfile(currentUser.uid, {
        phone: trimmedPhone,
        contactEmail: trimmedEmail,
      });
      await refreshUser();

      Alert.alert(t("common.success"), t("settings.editProfile.alertSaved"));
      router.back();
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : undefined;
      let message = t("settings.editProfile.saveFailed");
      if (code === "permission-denied") {
        message = t("settings.editProfile.permissionDenied");
      } else if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        message = t("settings.editProfile.wrongPassword");
      } else if (code === "auth/email-already-in-use") {
        message = t("settings.editProfile.emailInUse");
      } else if (code === "auth/requires-recent-login") {
        message = t("settings.editProfile.recentLoginRequired");
      } else if (code === "auth/invalid-email") {
        message = t("settings.editProfile.invalidEmail");
      } else if (code === "auth/network-request-failed") {
        message = t("auth.networkError");
      }
      Alert.alert(t("common.error"), message);
    } finally {
      setSaving(false);
    }
  };

  const emailHint = user?.isGuest
    ? t("settings.editProfile.guestEmailHint")
    : canUpdateAuthEmail
      ? undefined
      : t("settings.editProfile.contactEmailHint");

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950">
      <ScreenHeader title={t("settings.editProfile.title")} showBackButton />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          <View className="gap-4">
            <Input
              label={t("settings.editProfile.fullName")}
              value={name}
              onChangeText={setName}
              placeholder={t("settings.editProfile.fullNamePlaceholder")}
              editable={!loadingProfile && !saving}
            />

            <View>
              <Input
                label={t("settings.editProfile.email")}
                value={email}
                onChangeText={setEmail}
                placeholder={t("settings.editProfile.emailPlaceholder")}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loadingProfile && !saving}
                className="mb-0"
              />
              {emailHint ? (
                <Text className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {emailHint}
                </Text>
              ) : null}
            </View>

            {authEmailChanged ? (
              <Input
                label={t("settings.editProfile.currentPassword")}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder={t("settings.editProfile.currentPasswordPlaceholder")}
                isPassword
                editable={!saving}
              />
            ) : null}

            <Input
              label={t("settings.editProfile.phone")}
              value={phone}
              onChangeText={setPhone}
              placeholder={t("settings.editProfile.phonePlaceholder")}
              keyboardType="phone-pad"
              editable={!loadingProfile && !saving}
            />
          </View>
        </ScrollView>

        <View className="border-t border-slate-200 p-4 dark:border-slate-800">
          <Button
            label={t("common.saveChanges")}
            onPress={handleSave}
            loading={saving || loadingProfile}
            disabled={loadingProfile || !name.trim() || !email.trim()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

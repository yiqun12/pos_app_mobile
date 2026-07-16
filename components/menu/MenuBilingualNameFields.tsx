import {
  FormTextInput,
  formTextInputClassName,
} from "@/components/ui/FormTextInput";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import {
  buildDisplayName,
  hasBilingualSeparator,
  splitBilingualFields,
} from "@/lib/pos/menuBilingual";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, TouchableOpacity, View } from "react-native";

type MenuBilingualNameFieldsProps = {
  rawName: string;
  nameCN: string;
  onChangeRawName: (value: string) => void;
  onChangeNameCN: (value: string) => void;
  autoFocus?: boolean;
  footer?: React.ReactNode;
};

export function MenuBilingualNameFields({
  rawName,
  nameCN,
  onChangeRawName,
  onChangeNameCN,
  autoFocus = false,
  footer,
}: MenuBilingualNameFieldsProps) {
  const { t } = useTranslation();
  const responsive = useResponsiveLayout();
  const [quickInput, setQuickInput] = useState("");

  const displayPreview = useMemo(
    () => buildDisplayName(rawName, nameCN),
    [rawName, nameCN]
  );

  const applySplit = (source?: {
    quickInput?: string;
    overwrite?: boolean;
  }) => {
    const result = splitBilingualFields({
      rawName,
      nameCN,
      quickInput: source?.quickInput ?? quickInput,
      overwrite: source?.overwrite,
    });

    if (!result.changed) {
      Alert.alert(
        t("menu.item.splitBilingualTitle"),
        t("menu.item.splitBilingualNothingToSplit")
      );
      return false;
    }

    onChangeRawName(result.rawName);
    onChangeNameCN(result.nameCN);
    if (source?.quickInput !== undefined || quickInput.trim()) {
      setQuickInput("");
    }
    return true;
  };

  const handleRawNameBlur = () => {
    if (hasBilingualSeparator(rawName)) {
      const result = splitBilingualFields({ rawName, nameCN });
      if (result.changed) {
        onChangeRawName(result.rawName);
        onChangeNameCN(result.nameCN);
      }
    }
  };

  const handleQuickInputBlur = () => {
    if (hasBilingualSeparator(quickInput)) {
      applySplit({ quickInput, overwrite: true });
    }
  };

  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60">
      <View className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <View className="flex-row items-center gap-2">
          <Ionicons name="language-outline" size={18} color="#ea580c" />
          <Text
            style={{ fontSize: responsive.baseFontSize }}
            className="font-bold text-slate-900 dark:text-white"
          >
            {t("menu.item.bilingualSectionTitle")}
          </Text>
        </View>
        <Text className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {t("menu.item.bilingualSectionHint")}
        </Text>
      </View>

      <View className="gap-4 px-4 py-4">
        <View>
          <Text
            style={{ fontSize: responsive.baseFontSize - 2 }}
            className="mb-2 font-medium text-slate-700 dark:text-slate-300"
          >
            {t("menu.item.bilingualQuickInput")}
          </Text>
          <FormTextInput
            value={quickInput}
            onChangeText={setQuickInput}
            onBlur={handleQuickInputBlur}
            className={formTextInputClassName}
            placeholder={t("menu.item.bilingualQuickInputPlaceholder")}
            placeholderTextColor="#94a3b8"
          />
          <TouchableOpacity
            onPress={() => applySplit({ overwrite: true })}
            activeOpacity={0.8}
            className="mt-2 flex-row items-center justify-center gap-2 self-start rounded-full bg-orange-500 px-4 py-2.5"
          >
            <Ionicons name="git-branch-outline" size={16} color="white" />
            <Text className="text-sm font-semibold text-white">
              {t("menu.item.splitBilingual")}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="gap-3">
          <View>
            <Text
              style={{ fontSize: responsive.baseFontSize - 2 }}
              className="mb-2 font-medium text-slate-700 dark:text-slate-300"
            >
              {t("menu.item.englishName")}
            </Text>
            <FormTextInput
              value={rawName}
              onChangeText={onChangeRawName}
              onBlur={handleRawNameBlur}
              className={formTextInputClassName}
              placeholder={t("menu.item.englishNamePlaceholder")}
              placeholderTextColor="#94a3b8"
              autoFocus={autoFocus}
            />
          </View>

          <View>
            <Text
              style={{ fontSize: responsive.baseFontSize - 2 }}
              className="mb-2 font-medium text-slate-700 dark:text-slate-300"
            >
              {t("menu.item.chineseName")}
            </Text>
            <FormTextInput
              value={nameCN}
              onChangeText={onChangeNameCN}
              className={formTextInputClassName}
              placeholder={t("menu.item.chineseNamePlaceholder")}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {displayPreview ? (
          <View className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950">
            <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("menu.item.displayNamePreview")}
            </Text>
            <Text className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {displayPreview}
            </Text>
          </View>
        ) : null}

        {footer}
      </View>
    </View>
  );
}

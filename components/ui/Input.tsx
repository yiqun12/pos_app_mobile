import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

interface InputProps extends TextInputProps {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string;
  isPassword?: boolean;
  hidePlaceholderOnFocus?: boolean;
}

export function Input({
  label,
  icon,
  error,
  isPassword = false,
  hidePlaceholderOnFocus = false,
  className,
  placeholder,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const responsive = useResponsiveLayout();
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const fieldHeight = responsive.minTouchTargetSize;
  const resolvedPlaceholder =
    hidePlaceholderOnFocus && isFocused ? undefined : placeholder;

  return (
    <View className={`w-full ${className ?? "mb-4"}`}>
      {label && (
        <Text style={{ fontSize: responsive.baseFontSize - 2 }} className="mb-2 font-medium text-slate-700 dark:text-slate-300">
          {label}
        </Text>
      )}
      <View
        style={{
          minHeight: fieldHeight,
          width: "100%",
        }}
        className={`w-full flex-row items-center rounded-xl border bg-slate-50 px-4 dark:bg-slate-900 ${
          error
            ? "border-red-500"
            : "border-slate-200 dark:border-slate-700 focus:border-orange-500"
        }`}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={error ? "#ef4444" : colors.tabIconDefault}
            style={{ marginRight: 12, flexShrink: 0 }}
          />
        )}
        <TextInput
          style={{
            flex: 1,
            minWidth: 0,
            width: Platform.OS === "android" ? 0 : undefined,
            fontSize: responsive.baseFontSize,
            minHeight: fieldHeight,
            paddingVertical:
              Platform.OS === "ios"
                ? Math.max(10, Math.round((fieldHeight - responsive.baseFontSize) / 2))
                : 0,
            ...(Platform.OS === "android"
              ? {
                  height: fieldHeight,
                  includeFontPadding: false,
                  textAlignVertical: "center",
                }
              : {}),
          }}
          className="text-slate-900 dark:text-white"
          placeholder={resolvedPlaceholder}
          placeholderTextColor={colors.tabIconDefault}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ flexShrink: 0, marginLeft: 8 }}
          >
            <Ionicons
              name={showPassword ? "eye-off" : "eye"}
              size={20}
              color={colors.tabIconDefault}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <Text style={{ fontSize: responsive.baseFontSize - 2 }} className="mt-1.5 text-red-500">{error}</Text>
      )}
    </View>
  );
}

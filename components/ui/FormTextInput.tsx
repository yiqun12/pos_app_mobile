import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import React from "react";
import {
  Platform,
  TextInput,
  TextInputProps,
  TextStyle,
} from "react-native";

type FormTextInputProps = TextInputProps & {
  size?: "md" | "sm";
};

export function getFormTextInputStyle(
  fontSize: number,
  minHeight: number,
  size: "md" | "sm" = "md"
): TextStyle {
  const resolvedFontSize = size === "sm" ? fontSize - 2 : fontSize;
  const resolvedMinHeight = size === "sm" ? Math.max(40, minHeight - 4) : minHeight;
  const verticalPadding =
    Platform.OS === "ios"
      ? Math.max(11, Math.round((resolvedMinHeight - resolvedFontSize) / 2))
      : 10;

  return {
    fontSize: resolvedFontSize,
    minHeight: resolvedMinHeight,
    paddingHorizontal: size === "sm" ? 12 : 16,
    paddingVertical: verticalPadding,
    ...(Platform.OS === "android"
      ? {
          includeFontPadding: false,
          textAlignVertical: "center" as const,
        }
      : {}),
  };
}

export function FormTextInput({
  size = "md",
  className,
  style,
  ...props
}: FormTextInputProps) {
  const responsive = useResponsiveLayout();
  const fieldStyle = getFormTextInputStyle(
    responsive.baseFontSize,
    responsive.minTouchTargetSize,
    size
  );

  return (
    <TextInput
      className={className}
      style={[fieldStyle, style]}
      {...props}
    />
  );
}

export const formTextInputClassName =
  "rounded-xl border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-white";

export const formTextInputSmClassName =
  "rounded-lg border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

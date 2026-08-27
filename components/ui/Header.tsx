import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View, ViewProps } from "react-native";

interface ScreenHeaderProps extends ViewProps {
  title: string;
  subtitle?: string;
  /** Tighter padding + smaller subtitle for list screens. */
  compact?: boolean;
  rightElement?: React.ReactNode;
  showBackButton?: boolean;
  showCloseButton?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  compact = false,
  rightElement,
  showBackButton = false,
  showCloseButton = false,
  children,
  className,
  ...props
}: ScreenHeaderProps) {
  const router = useRouter();
  const responsive = useResponsiveLayout();
  const colorScheme = useColorScheme();
  const iconColor = Colors[colorScheme ?? "light"].text;
  const headerPadding = responsive.isTablet ? responsive.baseSpacing : 16;
  const headerGap = compact
    ? responsive.isTablet
      ? 6
      : 4
    : responsive.isTablet
      ? responsive.smallSpacing
      : 10;
  const verticalPadding = compact
    ? Math.max(10, Math.round(headerPadding * 0.65))
    : headerPadding;
  const backButtonSize = responsive.isTablet ? 24 : 22;

  return (
    <View
      className={`border-b border-slate-200 dark:border-slate-800 ${className || ""}`}
      style={{
        gap: headerGap,
        paddingHorizontal: headerPadding,
        paddingVertical: verticalPadding,
      }}
      {...props}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-2">
          {showBackButton && !showCloseButton && (
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={backButtonSize}
                color={iconColor}
              />
            </TouchableOpacity>
          )}
          {showCloseButton && (
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={backButtonSize} color={iconColor} />
            </TouchableOpacity>
          )}
          <View>
            <Text
              style={{
                fontSize: responsive.headingFontSize,
              }}
              className="font-bold text-slate-900 dark:text-white"
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  fontSize: compact
                    ? responsive.captionFontSize
                    : responsive.subheadingFontSize,
                  marginTop: compact ? 2 : 0,
                }}
                className="text-slate-500 dark:text-slate-400"
              >
                {subtitle}
              </Text>
            )}
          </View>
        </View>
        <View className="shrink-0 items-end justify-center">
          {rightElement}
        </View>
      </View>
      {children}
    </View>
  );
}

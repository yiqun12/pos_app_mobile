import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

type SeatGridLoadingOverlayProps = {
  visible: boolean;
  label: string;
};

export function SeatGridLoadingOverlay({ visible, label }: SeatGridLoadingOverlayProps) {
  if (!visible) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute left-0 right-0 top-3 items-center"
      style={{ zIndex: 50, elevation: 50 }}
    >
      <View className="flex-row items-center gap-2 rounded-full border border-slate-200/80 bg-white/95 px-3 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/95">
        <ActivityIndicator size="small" color="#F97316" />
        <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </Text>
      </View>
    </View>
  );
}

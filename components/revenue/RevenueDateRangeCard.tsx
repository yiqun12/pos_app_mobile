import { useColorScheme } from "@/hooks/use-color-scheme";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import {
  getBusinessDayRangeDisplay,
  type RevenueBusinessDayWindow,
} from "@/lib/pos/revenueBusinessDay";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

type RevenueDateRangeCardProps = {
  window: RevenueBusinessDayWindow;
  timeZone: string;
  orderCount?: number;
  loading?: boolean;
};

function RangeEndpoint({
  label,
  date,
  time,
  align,
}: {
  label: string;
  date: string;
  time: string;
  align: "start" | "end";
}) {
  const responsive = useResponsiveLayout();
  const dateFontSize = responsive.isTablet ? 15 : 14;

  return (
    <View className={`flex-1 ${align === "end" ? "items-end" : "items-start"}`}>
      <Text className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
        {label}
      </Text>
      <Text
        numberOfLines={1}
        style={{ fontSize: dateFontSize, lineHeight: dateFontSize + 4 }}
        className="mt-0.5 font-bold text-slate-900 dark:text-white"
      >
        {date}
      </Text>
      <View className="mt-0.5 flex-row items-center gap-0.5">
        <Ionicons name="time-outline" size={11} color="#94a3b8" />
        <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {time}
        </Text>
      </View>
    </View>
  );
}

export function RevenueDateRangeCard({
  window,
  timeZone,
  orderCount,
  loading = false,
}: RevenueDateRangeCardProps) {
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const responsive = useResponsiveLayout();
  const isDark = colorScheme === "dark";
  const rangeParts = useMemo(
    () => getBusinessDayRangeDisplay(window, timeZone),
    [timeZone, window]
  );

  return (
    <View
      className="overflow-hidden rounded-xl border border-orange-100 bg-white shadow-sm dark:border-orange-900/40 dark:bg-slate-900"
      style={{
        marginTop: responsive.smallSpacing,
        shadowColor: "#ea580c",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.06 : 0.04,
        shadowRadius: 4,
        elevation: 1,
      }}
    >
      <View className="h-0.5 bg-orange-500" />

      <View className="px-3 py-2">
        {rangeParts ? (
          <View className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/70">
            <View className="flex-row items-center">
              <RangeEndpoint
                label={t("revenue.start")}
                date={rangeParts.start.date}
                time={rangeParts.start.time}
                align="start"
              />

              <View className="mx-1.5 items-center justify-center">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-slate-900">
                  <Ionicons name="arrow-forward" size={13} color="#ea580c" />
                </View>
              </View>

              <RangeEndpoint
                label={t("revenue.end")}
                date={rangeParts.end.date}
                time={rangeParts.end.time}
                align="end"
              />
            </View>
          </View>
        ) : null}

        <View className="mt-1.5 flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-1">
            <Ionicons name="information-circle-outline" size={12} color="#94a3b8" />
            <Text
              numberOfLines={1}
              className="flex-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400"
            >
              {t("revenue.businessDayHintShort")}
            </Text>
          </View>

          {typeof orderCount === "number" ? (
            <View className="rounded-full bg-orange-50 px-2 py-0.5 dark:bg-orange-950/40">
              <Text className="text-[11px] font-semibold text-orange-700 dark:text-orange-300">
                {loading ? "…" : t("revenue.ordersCount", { count: orderCount })}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Text, TouchableOpacity, View } from "react-native";

export type NotificationType = "order" | "system" | "alert" | "payment";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  orderId?: string;
  tableName?: string;
  amount?: number;
}

interface NotificationCardProps {
  notification: Notification;
  onPress?: (notification: Notification) => void;
  onMarkRead?: (id: string) => void;
}

const typeConfig: Record<
  NotificationType,
  {
    icon: keyof typeof Ionicons.glyphMap;
    iconBg: string;
    iconColor: string;
    unreadBg: string;
    readBg: string;
  }
> = {
  order: {
    icon: "receipt-outline",
    iconBg: "bg-blue-500/10",
    iconColor: "#2563eb",
    unreadBg: "bg-blue-500/[0.06] dark:bg-blue-500/10",
    readBg: "bg-white dark:bg-slate-900",
  },
  payment: {
    icon: "card-outline",
    iconBg: "bg-emerald-500/10",
    iconColor: "#059669",
    unreadBg: "bg-emerald-500/[0.06] dark:bg-emerald-500/10",
    readBg: "bg-white dark:bg-slate-900",
  },
  alert: {
    icon: "warning-outline",
    iconBg: "bg-amber-500/10",
    iconColor: "#d97706",
    unreadBg: "bg-amber-500/[0.06] dark:bg-amber-500/10",
    readBg: "bg-white dark:bg-slate-900",
  },
  system: {
    icon: "information-circle-outline",
    iconBg: "bg-orange-500/10",
    iconColor: "#ea580c",
    unreadBg: "bg-orange-500/[0.06] dark:bg-orange-500/10",
    readBg: "bg-white dark:bg-slate-900",
  },
};

function formatShortOrderId(orderId: string): string {
  const tail = orderId.split("-").pop();
  if (tail && tail.length <= 10) {
    return `#${tail.toUpperCase()}`;
  }
  return `#${orderId.slice(-6).toUpperCase()}`;
}

function formatNotificationTime(timestamp: string): string {
  if (!timestamp || timestamp === "—") return "—";
  const parsed = Date.parse(timestamp);
  if (Number.isFinite(parsed)) {
    return new Date(parsed).toLocaleString(undefined, {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (timestamp.length >= 16) {
    return timestamp.slice(0, 16);
  }
  return timestamp;
}

export const NotificationCard = React.memo(function NotificationCard({
  notification,
  onPress,
}: NotificationCardProps) {
  const colorScheme = useColorScheme();
  const responsive = useResponsiveLayout();
  const { t } = useTranslation();
  const config = typeConfig[notification.type];
  const isDark = colorScheme === "dark";

  const badgeLabel = useMemo(() => {
    if (notification.type === "order") return t("notifications.badgeOrder");
    if (notification.type === "payment") return t("notifications.badgePayment");
    if (notification.type === "alert") return t("notifications.badgeAlert");
    return t("notifications.badgeSystem");
  }, [notification.type, t]);

  const metaLine = useMemo(() => {
    const parts = [badgeLabel];
    if (notification.tableName) {
      parts.push(notification.tableName);
    }
    if (notification.orderId) {
      parts.push(formatShortOrderId(notification.orderId));
    }
    parts.push(formatNotificationTime(notification.timestamp));
    return parts.join(" · ");
  }, [badgeLabel, notification.orderId, notification.tableName, notification.timestamp]);

  return (
    <TouchableOpacity
      onPress={() => onPress?.(notification)}
      activeOpacity={0.75}
      className={`mb-2.5 overflow-hidden rounded-2xl px-3.5 py-3 ${
        notification.isRead ? config.readBg : config.unreadBg
      }`}
      style={
        notification.isRead
          ? {
              shadowColor: "#0f172a",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: isDark ? 0.18 : 0.06,
              shadowRadius: 8,
              elevation: 2,
            }
          : undefined
      }
    >
      <View className="min-w-0 flex-row items-start gap-3">
        <View
          className={`h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${config.iconBg}`}
        >
          <Ionicons name={config.icon} size={22} color={config.iconColor} />
        </View>

        <View className="min-w-0 flex-1">
          <View className="flex-row items-start gap-2">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ fontSize: responsive.baseFontSize }}
              className={`min-w-0 flex-1 font-semibold ${
                notification.isRead
                  ? "text-slate-800 dark:text-slate-200"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {notification.title}
            </Text>

            {typeof notification.amount === "number" ? (
              <Text
                numberOfLines={1}
                style={{ fontSize: responsive.baseFontSize }}
                className="shrink-0 font-bold text-emerald-600 dark:text-emerald-400"
              >
                ${notification.amount.toFixed(2)}
              </Text>
            ) : null}
          </View>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ fontSize: responsive.baseFontSize - 1, lineHeight: responsive.baseFontSize + 2 }}
            className="mt-0.5 text-slate-500 dark:text-slate-400"
          >
            {notification.message}
          </Text>

          <View className="mt-1.5 flex-row items-center gap-1.5">
            {!notification.isRead ? (
              <View className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />
            ) : null}
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ fontSize: responsive.captionFontSize }}
              className="min-w-0 flex-1 text-slate-400 dark:text-slate-500"
            >
              {metaLine}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

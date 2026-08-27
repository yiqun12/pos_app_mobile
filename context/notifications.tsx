import type { Notification } from "@/components/notifications";
import { useAuth } from "@/context/auth";
import { useStoreSelection } from "@/context/store";
import {
  confirmAllPendingNotifications,
  confirmPendingNotification,
  subscribePendingNotifications,
} from "@/lib/firestore/repositories/notifications";
import type { PendingNotificationOrder } from "@/lib/firestore/types";
import { mapPendingOrdersToNotifications } from "@/lib/notifications/mapPendingOrders";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { useTranslation } from "react-i18next";

interface NotificationsContextValue {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: Error | null;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const userUid = user?.uid ?? null;
  const { currentStoreId } = useStoreSelection();
  const { t } = useTranslation();
  const [rawOrders, setRawOrders] = useState<PendingNotificationOrder[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userUid || !currentStoreId) {
      setRawOrders([]);
      setNotifications([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribePendingNotifications(
      userUid,
      currentStoreId,
      (orders) => {
        setRawOrders(orders);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error("Error loading pending notifications:", err);
        setRawOrders([]);
        setNotifications([]);
        setLoading(false);
        setError(err);
      }
    );

    return unsubscribe;
  }, [userUid, currentStoreId]);

  useEffect(() => {
    setNotifications(mapPendingOrdersToNotifications(rawOrders, t));
  }, [rawOrders, t]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications]
  );

  const markAsRead = useCallback(
    async (id: string) => {
      if (!userUid || !currentStoreId) return;
      await confirmPendingNotification(userUid, currentStoreId, id);
    },
    [currentStoreId, userUid]
  );

  const markAllAsRead = useCallback(async () => {
    if (!userUid || !currentStoreId || notifications.length === 0) return;
    await confirmAllPendingNotifications(
      userUid,
      currentStoreId,
      notifications.map((notification) => notification.id)
    );
  }, [currentStoreId, notifications, userUid]);

  const clearAll = useCallback(async () => {
    await markAllAsRead();
  }, [markAllAsRead]);

  const refresh = useCallback(async () => {
    // onSnapshot keeps data live; pull-to-refresh is a no-op beyond UX feedback.
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      markAsRead,
      markAllAsRead,
      clearAll,
      refresh,
    }),
    [clearAll, error, loading, markAllAsRead, markAsRead, notifications, refresh, unreadCount]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationsProvider");
  }
  return context;
}

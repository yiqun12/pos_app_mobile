import {
  BILLING_RULES,
  calculateTableTimingFee,
  createTableTimingProduct,
  endTableTimingProduct,
  getTableTimingBasePrice,
  getTableTimingElapsedMinutes,
  getTableTimingStartTimestamp,
  isActiveTableTimingProduct,
  buildTableTimingTimerKey,
  type BillingRuleId,
  type CustomBillingRule,
  type TimerAction,
} from "@/lib/pos/tableTiming";
import type { MenuItem } from "@/types/menu";
import {
  loadTableTimingTimersFromFirestore,
  removeTableTimingTimerFromFirestore,
  syncTableTimingTimerToFirestore,
} from "@/lib/pos/tableTimingFirestore";
import {
  loadTableTimingTimers,
  removeTableTimingTimer,
  removeTableTimingTimersForProduct,
  saveTableTimingTimer,
} from "@/lib/pos/tableTimingStorage";
import type { TableTimingTimer } from "@/lib/pos/tableTiming";
import { useCallback, useEffect, useMemo } from "react";
import { Alert, AppState } from "react-native";
import { getCartProductKey } from "@/lib/pos/orderTransforms";

type TableTimingContext = {
  menuItem: MenuItem;
  product?: any;
} | null;

type UseSeatTableTimingOptions = {
  userUid: string | null | undefined;
  currentStoreId: string | null;
  tableName: string | undefined;
  rawProducts: any[];
  saveToFirestore: (products: any[]) => Promise<void>;
  tableTimingContext: TableTimingContext;
  setTableTimingContext: (context: TableTimingContext) => void;
};

async function persistTableTimingTimer(
  userUid: string | null | undefined,
  timer: TableTimingTimer
): Promise<void> {
  await saveTableTimingTimer(timer);
  if (userUid) {
    await syncTableTimingTimerToFirestore(userUid, timer.storeId, timer);
  }
}

async function clearTableTimingTimer(
  userUid: string | null | undefined,
  timer: Pick<TableTimingTimer, "storeId" | "tableName" | "itemId" | "count">
): Promise<void> {
  await removeTableTimingTimersForProduct(timer);
  if (userUid) {
    await removeTableTimingTimerFromFirestore(
      userUid,
      timer.storeId,
      buildTableTimingTimerKey(timer)
    );
  }
}

export function useSeatTableTiming({
  userUid,
  currentStoreId,
  tableName,
  rawProducts,
  saveToFirestore,
  tableTimingContext,
  setTableTimingContext,
}: UseSeatTableTimingOptions) {
  const activeTableTimingProducts = useMemo(
    () => rawProducts.filter((product) => isActiveTableTimingProduct(product)),
    [rawProducts]
  );

  const confirmProceedWithActiveTiming = useCallback(() => {
    if (activeTableTimingProducts.length === 0) return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      Alert.alert(
        "Table Timing",
        "There are active table timing items that have not been ended. End table first for accurate billing.",
        [
          { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
          { text: "Continue", style: "destructive", onPress: () => resolve(true) },
        ]
      );
    });
  }, [activeTableTimingProducts.length]);

  useEffect(() => {
    if (!userUid || !currentStoreId || !tableName) return;
    void (async () => {
      try {
        const remoteTimers = await loadTableTimingTimersFromFirestore(
          userUid,
          currentStoreId,
          tableName
        );
        await Promise.all(remoteTimers.map((timer) => persistTableTimingTimer(userUid, timer)));
      } catch (error) {
        if (__DEV__) {
          console.warn("Table timing Firestore sync skipped:", error);
        }
      }
    })();
  }, [currentStoreId, tableName, userUid]);

  const processExpiredTableTimingTimers = useCallback(async () => {
    if (!currentStoreId || !tableName || rawProducts.length === 0) return;
    const entries = await loadTableTimingTimers();
    const now = Date.now();
    let nextProducts = rawProducts;
    let changedProducts = false;

    for (const entry of entries) {
      const timer = entry.timer;
      if (timer.storeId !== currentStoreId || timer.tableName !== tableName) continue;
      if (timer.absoluteEndTime > now) continue;

      const target = nextProducts.find(
        (product) =>
          String(product.id) === String(timer.itemId) &&
          String(product.count) === String(timer.count)
      );

      if (target && timer.action === "Auto Checkout" && isActiveTableTimingProduct(target)) {
        const startedAt = getTableTimingStartTimestamp(target);
        const basePrice = getTableTimingBasePrice(target);
        const totalMinutes = getTableTimingElapsedMinutes(startedAt, now);
        const finalFee = calculateTableTimingFee({
          totalMinutes,
          hourlyRate: basePrice,
          ruleId: timer.billingRule,
          customRule: timer.customRule,
        });
        nextProducts = nextProducts.map((product) =>
          String(product.id) === String(timer.itemId) &&
          String(product.count) === String(timer.count)
            ? endTableTimingProduct({
                product: { ...product, tableTimingTimer: undefined },
                finalFee,
                endedAt: now,
              })
            : product
        );
        changedProducts = true;
      }

      await removeTableTimingTimer(entry.key);
    }

    for (const product of nextProducts) {
      const timer = product.tableTimingTimer;
      if (!timer || timer.absoluteEndTime > now || !isActiveTableTimingProduct(product)) {
        continue;
      }

      if (timer.action === "Auto Checkout") {
        const startedAt = getTableTimingStartTimestamp(product);
        const basePrice = getTableTimingBasePrice(product);
        const totalMinutes = getTableTimingElapsedMinutes(startedAt, now);
        const finalFee = calculateTableTimingFee({
          totalMinutes,
          hourlyRate: basePrice,
          ruleId: product.tableTimingBillingRule ?? BILLING_RULES.RULE_6,
          customRule: product.tableTimingCustomRule,
        });
        nextProducts = nextProducts.map((candidate) =>
          String(candidate.id) === String(product.id) &&
          String(candidate.count) === String(product.count)
            ? endTableTimingProduct({
                product: { ...candidate, tableTimingTimer: undefined },
                finalFee,
                endedAt: now,
              })
            : candidate
        );
        changedProducts = true;
      } else if (timer.action === "Continue Billing") {
        nextProducts = nextProducts.map((candidate) =>
          String(candidate.id) === String(product.id) &&
          String(candidate.count) === String(product.count)
            ? { ...candidate, tableTimingTimer: undefined }
            : candidate
        );
        changedProducts = true;
      }
    }

    if (changedProducts) {
      await saveToFirestore(nextProducts);
    }
  }, [currentStoreId, rawProducts, saveToFirestore, tableName]);

  useEffect(() => {
    if (!currentStoreId || !tableName) return;
    void processExpiredTableTimingTimers();
  }, [currentStoreId, processExpiredTableTimingTimers, tableName, rawProducts]);

  useEffect(() => {
    if (!currentStoreId || !tableName || activeTableTimingProducts.length === 0) {
      return undefined;
    }
    const interval = setInterval(() => {
      void processExpiredTableTimingTimers();
    }, 5000);
    return () => clearInterval(interval);
  }, [
    activeTableTimingProducts.length,
    currentStoreId,
    processExpiredTableTimingTimers,
    tableName,
  ]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void processExpiredTableTimingTimers();
    });
    return () => subscription.remove();
  }, [processExpiredTableTimingTimers]);

  const handleStartTableTiming = useCallback(
    async ({
      remarks,
      billingRule,
      customRule,
      timerDurationMinutes,
      timerAction,
    }: {
      remarks: string;
      billingRule: BillingRuleId;
      customRule?: CustomBillingRule;
      timerDurationMinutes?: number;
      timerAction: TimerAction;
    }) => {
      if (!tableTimingContext?.menuItem || !currentStoreId || !tableName) return;
      const startedAt = Date.now();
      const product = createTableTimingProduct({
        menuItem: tableTimingContext.menuItem,
        count: startedAt + Math.floor(Math.random() * 1000),
        startedAt,
        remarks,
        billingRule,
        customRule,
      });
      if (timerDurationMinutes && timerDurationMinutes > 0 && timerAction !== "No Action") {
        product.tableTimingTimer = {
          durationMinutes: timerDurationMinutes,
          action: timerAction,
          timerSetAt: startedAt,
          absoluteEndTime: startedAt + timerDurationMinutes * 60000,
        };
      }
      await saveToFirestore([product, ...rawProducts]);

      if (timerDurationMinutes && timerDurationMinutes > 0 && timerAction !== "No Action") {
        await persistTableTimingTimer(userUid, {
          storeId: currentStoreId,
          tableName,
          itemId: product.id,
          count: product.count,
          action: timerAction,
          billingRule,
          customRule,
          timerSetAt: startedAt,
          durationMs: timerDurationMinutes * 60000,
          absoluteEndTime: startedAt + timerDurationMinutes * 60000,
        });
      }

      setTableTimingContext(null);
    },
    [
      currentStoreId,
      rawProducts,
      saveToFirestore,
      setTableTimingContext,
      tableName,
      tableTimingContext?.menuItem,
      userUid,
    ]
  );

  const handleEndTableTiming = useCallback(
    async ({
      finalFee,
      endedAt,
      remarks,
      billingRule,
      customRule,
    }: {
      finalFee: number;
      endedAt: number;
      remarks: string;
      billingRule: BillingRuleId;
      customRule?: CustomBillingRule;
    }) => {
      if (!tableTimingContext?.product) return;
      const target = tableTimingContext.product;
      const newRaw = rawProducts.map((product) => {
        if (getCartProductKey(product) !== getCartProductKey(target)) return product;
        const attributeSelected = {
          ...(product.attributeSelected ?? {}),
          ...(remarks.trim().length > 0 ? { 备注: [remarks.trim()] } : {}),
        };
        if (remarks.trim().length === 0) {
          delete attributeSelected["备注"];
        }
        return endTableTimingProduct({
          product: {
            ...product,
            attributeSelected,
            tableRemarks: remarks,
            tableTimingBillingRule: billingRule,
            tableTimingCustomRule: customRule,
            tableTimingTimer: undefined,
          },
          finalFee,
          endedAt,
        });
      });
      await saveToFirestore(newRaw);
      if (currentStoreId && tableName) {
        await clearTableTimingTimer(userUid, {
          storeId: currentStoreId,
          tableName,
          itemId: String(target.id),
          count: target.count,
        });
      }
      setTableTimingContext(null);
    },
    [
      currentStoreId,
      rawProducts,
      saveToFirestore,
      setTableTimingContext,
      tableName,
      tableTimingContext?.product,
      userUid,
    ]
  );

  return {
    activeTableTimingProducts,
    confirmProceedWithActiveTiming,
    handleStartTableTiming,
    handleEndTableTiming,
  };
}

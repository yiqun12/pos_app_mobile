import type { OrderItem } from "@/components/seats/types";
import { db } from "@/lib/firebase";
import { mapTableProductsToOrderItems } from "@/lib/pos/mapTableProductsToOrderItems";
import { formatWebDate } from "@/lib/pos/webDate";
import type { GlobalCustomization, MenuItem } from "@/types/menu";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";

type SeatOrderUser = {
  uid: string;
  email: string | null;
};

type UseSeatOrderSyncOptions = {
  user: SeatOrderUser | null;
  currentStoreId: string | null;
  tableName: string | undefined;
  availableMenuItems: MenuItem[];
  globalCustomizations: GlobalCustomization[];
  onCartCleared: () => void;
  onPaidAmountLoaded?: (amount: number) => void;
};

export function useSeatOrderSync({
  user,
  currentStoreId,
  tableName,
  availableMenuItems,
  globalCustomizations,
  onCartCleared,
  onPaidAmountLoaded,
}: UseSeatOrderSyncOptions) {
  const { t } = useTranslation();
  const [rawProducts, setRawProducts] = useState<any[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [sentProducts, setSentProducts] = useState<any[]>([]);
  const [terminals, setTerminals] = useState<any[]>([]);

  useEffect(() => {
    if (!user || !currentStoreId || !tableName) return;

    const docId = `${currentStoreId}-${tableName}`;
    const docRef = doc(
      db,
      "stripe_customers",
      user.uid,
      "TitleLogoNameContent",
      currentStoreId,
      "Table",
      docId
    );

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (typeof data.paidAmount === "number" && data.paidAmount > 0) {
            onPaidAmountLoaded?.(data.paidAmount);
          } else if (data.paidAmount === 0) {
            onPaidAmountLoaded?.(0);
          }
          if (data.product) {
            try {
              const parsed = JSON.parse(data.product);
              if (Array.isArray(parsed)) {
                setRawProducts(parsed);
                if (parsed.length === 0) {
                  setItems([]);
                  onCartCleared();
                } else {
                  setItems(
                    mapTableProductsToOrderItems(
                      parsed,
                      availableMenuItems,
                      globalCustomizations
                    )
                  );
                }
                return;
              }
            } catch (error) {
              console.error("Error parsing table product:", error);
            }
          }
        }

        setRawProducts([]);
        setItems([]);
        onCartCleared();
      },
      (error) => {
        console.error("Error listening to table updates:", error);
      }
    );

    return () => unsubscribe();
  }, [
    availableMenuItems,
    currentStoreId,
    globalCustomizations,
    onCartCleared,
    onPaidAmountLoaded,
    tableName,
    user,
  ]);

  useEffect(() => {
    if (!user || !currentStoreId) return;

    const terminalsRef = collection(
      db,
      "stripe_customers",
      user.uid,
      "TitleLogoNameContent",
      currentStoreId,
      "terminals"
    );
    const unsubscribe = onSnapshot(
      terminalsRef,
      (snapshot) => {
        const nextTerminals = snapshot.docs
          .map((terminal) => ({ id: terminal.id, ...terminal.data() }))
          .sort((a: any, b: any) =>
            String(b.date ?? "").localeCompare(String(a.date ?? ""))
          );
        setTerminals(nextTerminals);
      },
      (error) => {
        console.error("Error listening to terminals:", error);
      }
    );

    return () => unsubscribe();
  }, [currentStoreId, user]);

  useEffect(() => {
    if (!user || !currentStoreId || !tableName) return;

    const tableDocId = `${currentStoreId}-${tableName}`;
    const sentRef = doc(
      db,
      "stripe_customers",
      user.uid,
      "TitleLogoNameContent",
      currentStoreId,
      "TableIsSent",
      `${tableDocId}-isSent`
    );
    const unsubscribe = onSnapshot(
      sentRef,
      (docSnap) => {
        if (!docSnap.exists()) {
          setSentProducts([]);
          return;
        }
        const product = docSnap.data().product;
        if (typeof product !== "string" || product.length === 0) {
          setSentProducts([]);
          return;
        }
        try {
          const parsed = JSON.parse(product);
          setSentProducts(Array.isArray(parsed) ? parsed : []);
        } catch {
          setSentProducts([]);
        }
      },
      (error) => {
        console.error("Error listening to TableIsSent:", error);
      }
    );

    return () => unsubscribe();
  }, [currentStoreId, tableName, user]);

  const saveToFirestore = useCallback(
    async (newRawProducts: any[]) => {
      if (!user || !currentStoreId || !tableName) return;
      const docId = `${currentStoreId}-${tableName}`;
      const docRef = doc(
        db,
        "stripe_customers",
        user.uid,
        "TitleLogoNameContent",
        currentStoreId,
        "Table",
        docId
      );

      try {
        await setDoc(
          docRef,
          {
            product: JSON.stringify(newRawProducts),
            date: formatWebDate(),
          },
          { merge: true }
        );
      } catch (error) {
        console.error("Error writing to Table collection:", error);
        Alert.alert(t("common.error"), "Failed to update table in database");
      }
    },
    [currentStoreId, t, tableName, user]
  );

  const clearTableInFirestore = useCallback(async () => {
    if (!user || !currentStoreId || !tableName) return;
    const tableDocId = `${currentStoreId}-${tableName}`;
    const tableRef = doc(
      db,
      "stripe_customers",
      user.uid,
      "TitleLogoNameContent",
      currentStoreId,
      "Table",
      tableDocId
    );
    const sentRef = doc(
      db,
      "stripe_customers",
      user.uid,
      "TitleLogoNameContent",
      currentStoreId,
      "TableIsSent",
      `${tableDocId}-isSent`
    );
    const dateStr = formatWebDate();

    await Promise.all([
      setDoc(tableRef, { product: "[]", paidAmount: 0, date: dateStr }, { merge: true }),
      setDoc(sentRef, { product: "[]", date: dateStr }, { merge: true }),
    ]);
  }, [currentStoreId, tableName, user]);

  const savePaidAmount = useCallback(
    async (amount: number) => {
      if (!user || !currentStoreId || !tableName) return;
      const docId = `${currentStoreId}-${tableName}`;
      const docRef = doc(
        db,
        "stripe_customers",
        user.uid,
        "TitleLogoNameContent",
        currentStoreId,
        "Table",
        docId
      );
      try {
        await setDoc(
          docRef,
          { paidAmount: roundMoney(amount), date: formatWebDate() },
          { merge: true }
        );
      } catch (error) {
        console.error("Error saving paidAmount:", error);
      }
    },
    [currentStoreId, tableName, user]
  );

  return {
    rawProducts,
    setRawProducts,
    items,
    sentProducts,
    terminals,
    saveToFirestore,
    clearTableInFirestore,
    savePaidAmount,
  };
}

function roundMoney(value: number): number {
  return Number(Math.max(0, value).toFixed(2));
}

import { MenuSelectionModal } from "@/components/menu/modals/MenuSelectionModal";
import { PickupHeader } from "@/components/pickup/PickupHeader";
import { AdjustmentModal } from "@/components/seats/modals/AdjustmentModal";
import { PaymentModal } from "@/components/seats/modals/PaymentModal";
import { PriceEditModal } from "@/components/seats/modals/PriceEditModal";
import { OrderItemRow } from "@/components/seats/order/OrderItemRow";
import { OrderSummary } from "@/components/seats/order/OrderSummary";
import { Order, OrderItem } from "@/components/seats/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/auth";
import { useMenu } from "@/context/menu";
import { useStoreSelection } from "@/context/store";
import { useSeatOrderSync } from "@/hooks/seats/useSeatOrderSync";
import { useTerminalPaymentWatcher } from "@/hooks/payments/useTerminalPaymentWatcher";
import { useModalAction } from "@/hooks/useModalAction";
import { useStore } from "@/hooks/firestore/useStore";
import { db, functions } from "@/lib/firebase";
import {
  buildCashPaymentBreakdown,
  calculateWebOrderTotals,
  cartItemSignature,
  cleanProductData,
  createWebCartItem,
  diffKitchenChanges,
  getCartProductKey,
  getProductsSubtotal,
} from "@/lib/pos/orderTransforms";
import { getSelectedTerminalId } from "@/lib/pos/terminalStorage";
import { formatWebDate } from "@/lib/pos/webDate";
import { Ionicons } from "@expo/vector-icons";
import { httpsCallable } from "firebase/functions";
import { addDoc, collection, doc, setDoc } from "firebase/firestore";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PICKUP_TABLE_PREFIX = "TakeOut";

function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {children}
    </View>
  );
}

export default function NewPickupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { currentStoreId } = useStoreSelection();
  const { data: store } = useStore();
  const { items: menuItems, globalCustomizations } = useMenu();

  const orderDocIdRef = useRef(`PU${Date.now()}`);
  const tableName = `${PICKUP_TABLE_PREFIX}-${orderDocIdRef.current}`;

  const [customerName, setCustomerName] = useState("");
  const [manualAdjustment, setManualAdjustment] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [pendingCardPaymentIntentId, setPendingCardPaymentIntentId] = useState<string | null>(null);

  const [menuModalVisible, setMenuModalVisible] = useState(false);
  const [priceEditItem, setPriceEditItem] = useState<OrderItem | null>(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [adjustmentModalVisible, setAdjustmentModalVisible] = useState(false);

  const availableMenuItems = useMemo(
    () => (menuItems.length > 0 ? menuItems : (store?.menu?.items ?? [])),
    [menuItems, store?.menu?.items]
  );

  const resetPaymentState = useCallback(() => {
    setPaidAmount(0);
    setManualAdjustment(0);
  }, []);

  const handlePaidAmountLoaded = useCallback((amount: number) => {
    setPaidAmount(amount);
  }, []);

  const {
    rawProducts,
    items,
    sentProducts,
    terminals,
    saveToFirestore,
    clearTableInFirestore,
    savePaidAmount,
  } = useSeatOrderSync({
    user,
    currentStoreId,
    tableName,
    availableMenuItems,
    globalCustomizations,
    onCartCleared: resetPaymentState,
    onPaidAmountLoaded: handlePaidAmountLoaded,
  });

  useModalAction((modalName) => {
    if (modalName === "menu") setMenuModalVisible(true);
    else if (modalName === "adjustment") setAdjustmentModalVisible(true);
    else if (modalName === "payment") setPaymentModalVisible(true);
  });

  const order = useMemo<Order>(() => {
    const itemsSubtotal = getProductsSubtotal(rawProducts, { includeSurcharge: false });
    const taxRate = store?.taxRate ?? 0;
    const discount = manualAdjustment < 0 ? Math.abs(manualAdjustment) : 0;
    const totals = calculateWebOrderTotals({
      itemsSubtotal,
      taxRate,
      discount,
      serviceFee: 0,
      tip: 0,
      taxExempt: false,
    });

    return {
      id: orderDocIdRef.current,
      seatId: "pickup",
      items,
      subtotal: totals.subtotal,
      taxableSubtotal: totals.taxableSubtotal,
      taxRate: taxRate / 100,
      taxAmount: totals.tax,
      serviceFee: 0,
      manualAdjustment,
      discount: totals.totalDiscount,
      total: totals.total,
      status: paidAmount >= totals.total ? "paid" : paidAmount > 0 ? "partially_paid" : "unpaid",
      paidAmount,
      createdAt: Date.now(),
    };
  }, [items, manualAdjustment, paidAmount, rawProducts, store?.taxRate]);

  const orderTotalRef = useRef(0);
  orderTotalRef.current = order.total;
  const paidAmountRef = useRef(paidAmount);
  paidAmountRef.current = paidAmount;

  const remaining = Math.max(0, order.total - paidAmount);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const writeKitchenEvents = async ({ silent = false }: { silent?: boolean } = {}) => {
    if (!user || !currentStoreId) return;
    const { added, deleted } = diffKitchenChanges(sentProducts, rawProducts);
    const date = formatWebDate();
    const cleanedAdded = cleanProductData(added);
    const cleanedDeleted = cleanProductData(deleted);
    const writes: Promise<unknown>[] = [];

    const writeEvent = (collectionName: "SendToKitchen" | "DeletedSendToKitchen", data: any[]) =>
      addDoc(
        collection(db, "stripe_customers", user.uid, "TitleLogoNameContent", currentStoreId, collectionName),
        { date, data, selectedTable: tableName }
      );

    if (cleanedAdded.length > 0) writes.push(writeEvent("SendToKitchen", cleanedAdded));
    if (cleanedDeleted.length > 0) writes.push(writeEvent("DeletedSendToKitchen", cleanedDeleted));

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
    writes.push(setDoc(sentRef, { product: JSON.stringify(rawProducts), date }, { merge: true }));
    await Promise.all(writes);

    if (!silent) {
      Alert.alert(
        t("seats.kitchenTitle"),
        cleanedAdded.length || cleanedDeleted.length
          ? t("seats.kitchenSent")
          : t("seats.kitchenNoChanges")
      );
    }
  };

  const writeCashSuccessPayment = async (baseAmount: number) => {
    if (!user || !currentStoreId || !store) return;
    const dateStr = formatWebDate();
    const discount = order.discount ?? (manualAdjustment < 0 ? Math.abs(manualAdjustment) : 0);
    const paymentRatio = order.total > 0 ? Math.min(1, baseAmount / order.total) : 1;
    const paymentTotal = baseAmount;

    await addDoc(
      collection(db, "stripe_customers", user.uid, "TitleLogoNameContent", currentStoreId, "success_payment"),
      {
        amount: Math.round(paymentTotal * 100),
        amount_capturable: 0,
        amount_details: { tip: { amount: 0 } },
        amount_received: Math.round(paymentTotal * 100),
        application: "",
        application_fee_amount: 0,
        automatic_payment_methods: null,
        canceled_at: null,
        cancellation_reason: null,
        capture_method: "automatic",
        client_secret: "pi_none",
        confirmation_method: "automatic",
        created: 0,
        currency: "usd",
        customer: null,
        dateTime: dateStr,
        description: null,
        id: "pi_none",
        invoice: null,
        last_payment_error: null,
        latest_charge: "ch_none",
        livemode: true,
        metadata: {
          discount: Number((discount * paymentRatio).toFixed(2)),
          isDine: "TakeOut",
          service_fee: 0,
          subtotal: Number(((order.taxableSubtotal ?? order.subtotal) * paymentRatio).toFixed(2)),
          tax: Number((order.taxAmount * paymentRatio).toFixed(2)),
          tips: 0,
          total: Number(paymentTotal.toFixed(2)),
        },
        next_action: null,
        object: "payment_intent",
        on_behalf_of: null,
        payment_method: "pm_none",
        payment_method_configuration_details: null,
        payment_method_options: {},
        card_present: {},
        request_extended_authorization: false,
        request_incremental_authorization_support: false,
        payment_method_types: ["Paid_by_Cash"],
        powerBy: "Paid by Cash",
        processing: null,
        receiptData: JSON.stringify(cleanProductData(rawProducts)),
        receipt_email: null,
        review: null,
        setup_future_usage: null,
        shipping: null,
        source: null,
        statement_descriptor: null,
        statement_descriptor_suffix: null,
        status: "succeeded",
        store: currentStoreId,
        storeOwnerId: user.uid,
        stripe_store_acct: store.stripeStoreAcct ?? "",
        tableNum: tableName,
        transfer_data: null,
        transfer_group: null,
        uid: user.uid,
        user_email: user.email ?? "",
        ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
      }
    );
  };

  const requestTerminalPayment = async (amount: number) => {
    if (!user || !currentStoreId || !store) return;
    if (!store.stripeStoreAcct) {
      Alert.alert(t("common.error"), "Stripe is not connected for this store");
      return;
    }

    const storedTerminalId = await getSelectedTerminalId(currentStoreId);
    const terminal = terminals.find((item) => item.id === storedTerminalId) ?? terminals[0];
    const readerId = terminal?.readerId ?? terminal?.reader_id;
    if (!readerId) {
      Alert.alert(t("common.error"), "No available card terminal for this store");
      return;
    }

    const createPaymentIntent = httpsCallable(functions, "createPaymentIntent");
    const processPayment = httpsCallable(functions, "processPayment");
    const discount = order.discount ?? (manualAdjustment < 0 ? Math.abs(manualAdjustment) : 0);
    const intentResponse: any = await createPaymentIntent({
      amount: Math.round(amount * 100),
      connected_stripe_account_id: store.stripeStoreAcct,
      receipt_JSON: JSON.stringify(cleanProductData(rawProducts)),
      storeID: currentStoreId,
      selectedTable: tableName,
      uid: user.uid,
      user_email: user.email,
      discount,
      service_fee: 0,
    });
    const paymentIntentId = intentResponse.data?.id;
    if (!paymentIntentId) throw new Error("createPaymentIntent did not return an id");

    await processPayment({
      reader_id: readerId,
      payment_intent_id: paymentIntentId,
      connected_stripe_account_id: store.stripeStoreAcct,
      amount: Math.round(amount * 100),
    });
    setPendingCardPaymentIntentId(paymentIntentId);
    Alert.alert(t("seats.cardPaymentTitle"), t("seats.cardPaymentSent"));
  };

  const handleTerminalPaymentSucceeded = useCallback(
    async (payment: Record<string, any>) => {
      const paymentTotal = Number(
        payment.metadata?.total ?? (payment.amount_received ?? 0) / 100
      );
      const nextPaidAmount = paidAmountRef.current + paymentTotal;
      const total = orderTotalRef.current;

      if (nextPaidAmount >= total - 0.01) {
        await clearTableInFirestore();
        resetPaymentState();
        Alert.alert(t("pickup.orderCompletedTitle"), t("pickup.orderCompletedMessage"));
        router.back();
      } else {
        setPaidAmount(nextPaidAmount);
        await savePaidAmount(nextPaidAmount);
        Alert.alert(t("seats.paymentSuccessful"), t("seats.cardPaymentCompleted"));
      }
      setPendingCardPaymentIntentId(null);
    },
    [clearTableInFirestore, resetPaymentState, router, savePaidAmount, t]
  );

  useTerminalPaymentWatcher({
    uid: user?.uid,
    storeId: currentStoreId,
    paymentIntentId: pendingCardPaymentIntentId,
    onSucceeded: handleTerminalPaymentSucceeded,
  });

  const persistCustomerName = async (name: string) => {
    if (!user || !currentStoreId) return;
    const docId = `${currentStoreId}-${tableName}`;
    await setDoc(
      doc(db, "stripe_customers", user.uid, "TitleLogoNameContent", currentStoreId, "Table", docId),
      { customerName: name.trim(), date: formatWebDate() },
      { merge: true }
    );
  };

  const handleAddItem = (orderItem: OrderItem) => {
    const menuItem = availableMenuItems.find((item) => item.id === orderItem.menuItemId);
    const newProduct = createWebCartItem({
      orderItem,
      menuItem,
      count: Date.now() + Math.floor(Math.random() * 1000),
    });
    const newSignature = cartItemSignature(newProduct);
    const existingIndex = rawProducts.findIndex(
      (product) =>
        cartItemSignature({
          id: product.id,
          attributeSelected: product.attributeSelected ?? {},
        }) === newSignature
    );
    let nextRaw: any[];
    if (existingIndex > -1) {
      nextRaw = [...rawProducts];
      const existing = nextRaw[existingIndex];
      const newQty = (existing.quantity ?? 1) + 1;
      const basePrice = parseFloat(existing.subtotal || "0");
      nextRaw[existingIndex] = {
        ...existing,
        quantity: newQty,
        itemTotalPrice: parseFloat((basePrice * newQty).toFixed(2)),
      };
    } else {
      nextRaw = [newProduct, ...rawProducts];
    }
    void saveToFirestore(nextRaw);
    if (customerName.trim()) {
      void persistCustomerName(customerName);
    }
  };

  const handleIncrement = (id: string) => {
    const nextRaw = rawProducts.map((product) => {
      if (String(product.count) !== id) return product;
      const newQty = (product.quantity ?? 1) + 1;
      const basePrice = parseFloat(product.subtotal || "0");
      return {
        ...product,
        quantity: newQty,
        itemTotalPrice: parseFloat((basePrice * newQty).toFixed(2)),
      };
    });
    void saveToFirestore(nextRaw);
  };

  const handleDecrement = (id: string) => {
    const nextRaw = rawProducts
      .map((product) => {
        if (String(product.count) !== id) return product;
        const newQty = (product.quantity ?? 1) - 1;
        if (newQty <= 0) return null;
        const basePrice = parseFloat(product.subtotal || "0");
        return {
          ...product,
          quantity: newQty,
          itemTotalPrice: parseFloat((basePrice * newQty).toFixed(2)),
        };
      })
      .filter(Boolean);
    void saveToFirestore(nextRaw);
  };

  const handlePayment = async (method: "cash" | "card" | "split", amount: number) => {
    if (items.length === 0) return;

    try {
      await writeKitchenEvents({ silent: true });

      if (method === "cash") {
        const breakdown = buildCashPaymentBreakdown({
          amountDue: Math.max(0, order.total - paidAmount),
          cashReceived: amount,
        });
        await writeCashSuccessPayment(breakdown.basePayment);
        const nextPaidAmount = paidAmount + breakdown.basePayment;
        if (nextPaidAmount >= order.total) {
          await clearTableInFirestore();
          resetPaymentState();
          Alert.alert(t("pickup.orderCompletedTitle"), t("pickup.orderCompletedMessage"));
          router.back();
        } else {
          setPaidAmount(nextPaidAmount);
          await savePaidAmount(nextPaidAmount);
          Alert.alert(
            t("seats.paymentSuccessful"),
            t("pickup.paymentReceived", {
              amount: breakdown.paymentTotal.toFixed(2),
              method: "cash",
            })
          );
        }
        return;
      }

      if (method === "card") {
        await requestTerminalPayment(amount);
        return;
      }

      setPaidAmount((prev) => prev + amount);
      Alert.alert(
        t("seats.paymentSuccessful"),
        t("pickup.paymentReceived", { amount: amount.toFixed(2), method })
      );
    } catch (error) {
      console.error("Pickup payment failed:", error);
      Alert.alert(t("common.error"), "Failed to process payment");
    }
  };

  const openMenu = () => setMenuModalVisible(true);

  return (
    <SafeAreaView
      className="flex-1 bg-slate-50 dark:bg-slate-950"
      edges={["top", "left", "right"]}
    >
      <View className="flex-1">
        <MenuSelectionModal
          visible={menuModalVisible}
          onClose={() => setMenuModalVisible(false)}
          onSelect={(item) => {
            handleAddItem(item);
            setMenuModalVisible(false);
          }}
        />
        <AdjustmentModal
          visible={adjustmentModalVisible}
          onClose={() => setAdjustmentModalVisible(false)}
          onConfirm={(adjustment) => {
            setManualAdjustment(adjustment);
            setAdjustmentModalVisible(false);
          }}
        />
        <PaymentModal
          visible={paymentModalVisible}
          onClose={() => setPaymentModalVisible(false)}
          total={order.total}
          remaining={remaining}
          onPayment={handlePayment}
        />
        <PriceEditModal
          visible={!!priceEditItem}
          onClose={() => setPriceEditItem(null)}
          itemName={priceEditItem ? priceEditItem.name : ""}
          initialPrice={priceEditItem ? priceEditItem.price : 0}
          onSave={(newPrice) => {
            if (!priceEditItem) return;
            const nextRaw = rawProducts.map((product) => {
              if (getCartProductKey(product) !== priceEditItem.id) return product;
              const quantity = product.quantity ?? 1;
              return {
                ...product,
                subtotal: String(newPrice),
                itemTotalPrice: parseFloat((newPrice * quantity).toFixed(2)),
              };
            });
            void saveToFirestore(nextRaw);
            setPriceEditItem(null);
          }}
        />

        <PickupHeader />

        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-4 flex-row items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 dark:border-orange-900/50 dark:bg-orange-950/40">
            <Ionicons name="bag-handle-outline" size={20} color="#ea580c" />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-slate-900 dark:text-white">
                {t("pickup.newPickupOrder")}
              </Text>
              <Text className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                {t("pickup.orderDescription")}
              </Text>
            </View>
          </View>

          <SectionCard className="mb-4 p-4">
            <Input
              label={t("pickup.customerNameOrId")}
              icon="person-outline"
              placeholder={t("pickup.customerNamePlaceholder")}
              value={customerName}
              onChangeText={setCustomerName}
              onBlur={() => void persistCustomerName(customerName)}
              className="mb-0"
            />
          </SectionCard>

          <SectionCard className="mb-4">
            <View className="flex-row items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
              <View className="flex-row items-center gap-2">
                <Text className="text-base font-bold text-slate-900 dark:text-white">
                  {t("pickup.items")}
                </Text>
                {itemCount > 0 ? (
                  <View className="rounded-full bg-orange-500 px-2 py-0.5">
                    <Text className="text-xs font-semibold text-white">{itemCount}</Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={openMenu}
                activeOpacity={0.75}
                className="flex-row items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-2"
              >
                <Ionicons name="add" size={16} color="white" />
                <Text className="text-sm font-semibold text-white">{t("pickup.addItem")}</Text>
              </TouchableOpacity>
            </View>

            {items.length === 0 ? (
              <TouchableOpacity
                onPress={openMenu}
                activeOpacity={0.8}
                className="items-center px-6 py-10"
              >
                <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <Ionicons name="restaurant-outline" size={28} color="#94a3b8" />
                </View>
                <Text className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t("pickup.noItemsAdded")}
                </Text>
                <Text className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("pickup.tapToAddItems")}
                </Text>
              </TouchableOpacity>
            ) : (
              <View className="px-4 pt-2">
                {items.map((item) => (
                  <OrderItemRow
                    key={item.id}
                    item={item}
                    onIncrement={handleIncrement}
                    onDecrement={handleDecrement}
                    onPress={setPriceEditItem}
                  />
                ))}
              </View>
            )}
          </SectionCard>

          <SectionCard className="p-4">
            <OrderSummary order={order} />
            <TouchableOpacity
              onPress={() => setAdjustmentModalVisible(true)}
              className="mt-3 flex-row items-center justify-center rounded-xl border border-dashed border-orange-300 bg-orange-50/60 py-2.5 dark:border-orange-800 dark:bg-orange-950/30"
            >
              <Ionicons name="options-outline" size={18} color="#ea580c" />
              <Text className="ml-2 text-sm font-semibold text-orange-600 dark:text-orange-400">
                {t("pickup.adjustmentsAndFees")}
              </Text>
            </TouchableOpacity>
          </SectionCard>
        </ScrollView>

        <SafeAreaView
          edges={["bottom"]}
          className="border-t border-slate-200 bg-white px-4 pt-3 dark:border-slate-800 dark:bg-slate-950"
        >
          <View className="mb-3 flex-row items-end justify-between">
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              {t("pickup.amountDue")}
            </Text>
            <Text className="text-2xl font-bold text-slate-900 dark:text-white">
              ${remaining.toFixed(2)}
            </Text>
          </View>
          <View className="flex-row gap-3 pb-1">
            <Button
              label={t("seats.sendToKitchen")}
              variant="outline"
              className="flex-1"
              disabled={items.length === 0}
              onPress={() => void writeKitchenEvents({ silent: false })}
            />
            <Button
              label={t("pickup.payNow")}
              className="flex-1"
              onPress={() => setPaymentModalVisible(true)}
              disabled={items.length === 0 || remaining <= 0}
            />
          </View>
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
}

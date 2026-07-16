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
import { useModalAction } from "@/hooks/useModalAction";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

  useModalAction((modalName) => {
    if (modalName === "menu") {
      setMenuModalVisible(true);
    } else if (modalName === "adjustment") {
      setAdjustmentModalVisible(true);
    } else if (modalName === "payment") {
      setPaymentModalVisible(true);
    }
  });

  const [customerName, setCustomerName] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [serviceFeeEnabled] = useState(false);
  const [manualAdjustment, setManualAdjustment] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);

  const [menuModalVisible, setMenuModalVisible] = useState(false);
  const [priceEditItem, setPriceEditItem] = useState<OrderItem | null>(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [adjustmentModalVisible, setAdjustmentModalVisible] = useState(false);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const order = useMemo<Order>(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const taxRate = 0.08875;
    const taxAmount = subtotal * taxRate;
    const serviceFee = serviceFeeEnabled ? subtotal * 0.18 : 0;
    const total = subtotal + taxAmount + serviceFee + manualAdjustment;

    return {
      id: `PU-${Date.now()}`,
      seatId: "pickup",
      items,
      subtotal,
      taxRate,
      taxAmount,
      serviceFee,
      manualAdjustment,
      total,
      status: paidAmount >= total ? "paid" : "unpaid",
      paidAmount,
      createdAt: Date.now(),
    };
  }, [items, serviceFeeEnabled, manualAdjustment, paidAmount]);

  const remaining = Math.max(0, order.total - paidAmount);

  const handleAddItem = (menuItem: { name: string; price: number }) => {
    const newItem: OrderItem = {
      id: Date.now().toString(),
      name: menuItem.name,
      price: menuItem.price,
      quantity: 1,
      originalPrice: menuItem.price,
    };
    setItems((prev) => [...prev, newItem]);
  };

  const handleIncrement = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const handleDecrement = (id: string) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            return { ...item, quantity: item.quantity - 1 };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handlePayment = (method: string, amount: number) => {
    setPaidAmount((prev) => prev + amount);
    Alert.alert(
      t("common.success"),
      t("pickup.paymentReceived", {
        amount: amount.toFixed(2),
        method,
      })
    );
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
            if (priceEditItem) {
              setItems((prev) =>
                prev.map((i) =>
                  i.id === priceEditItem.id ? { ...i, price: newPrice } : i
                )
              );
              setPriceEditItem(null);
            }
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
                    <Text className="text-xs font-semibold text-white">
                      {itemCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={openMenu}
                activeOpacity={0.75}
                className="flex-row items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-2"
              >
                <Ionicons name="add" size={16} color="white" />
                <Text className="text-sm font-semibold text-white">
                  {t("pickup.addItem")}
                </Text>
              </TouchableOpacity>
            </View>

            {items.length === 0 ? (
              <TouchableOpacity
                onPress={openMenu}
                activeOpacity={0.8}
                className="items-center px-6 py-10"
              >
                <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <Ionicons
                    name="restaurant-outline"
                    size={28}
                    color="#94a3b8"
                  />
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
              label={t("pickup.completeOrder")}
              variant="outline"
              className="flex-1"
              onPress={() => {
                Alert.alert(
                  t("pickup.orderCompletedTitle"),
                  t("pickup.orderCompletedMessage")
                );
                router.back();
              }}
            />
            <Button
              label={t("pickup.payNow")}
              className="flex-1"
              onPress={() => setPaymentModalVisible(true)}
              disabled={remaining <= 0 && items.length > 0}
            />
          </View>
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
}

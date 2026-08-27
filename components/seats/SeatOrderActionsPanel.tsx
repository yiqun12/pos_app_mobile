import { Button } from "@/components/ui/Button";
import { OrderSummary } from "@/components/seats/order/OrderSummary";
import type { Order } from "@/components/seats/types";
import React from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

type SeatOrderActionsPanelProps = {
  order: Order;
  hasOrderItems: boolean;
  taxExempt: boolean;
  serviceFeeAmount: number;
  onToggleTaxExempt: () => void;
  onOpenServiceFee: () => void;
  onOpenAdjustment: () => void;
  onPrintOrder: () => void;
  onPrintReceipt: () => void;
  onOpenSplitPayment: () => void;
  onMarkUnpaid: () => void;
  onOpenPayment: () => void;
  onSendToKitchen: () => void;
  beforeAction?: () => void;
};

export function SeatOrderActionsPanel({
  order,
  hasOrderItems,
  taxExempt,
  serviceFeeAmount,
  onToggleTaxExempt,
  onOpenServiceFee,
  onOpenAdjustment,
  onPrintOrder,
  onPrintReceipt,
  onOpenSplitPayment,
  onMarkUnpaid,
  onOpenPayment,
  onSendToKitchen,
  beforeAction,
}: SeatOrderActionsPanelProps) {
  const { t } = useTranslation();

  const runAction = (action: () => void) => {
    beforeAction?.();
    action();
  };

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <OrderSummary order={order} />

      <View className="mt-4">
        <Button
          label={taxExempt ? t("seats.taxExemptEnabled") : t("seats.taxExempt")}
          variant={taxExempt ? "primary" : "outline"}
          icon="pricetag"
          onPress={onToggleTaxExempt}
          disabled={!hasOrderItems}
        />
      </View>

      <View className="mt-4 flex-row gap-2">
        <View className="flex-1">
          <Button
            label={
              serviceFeeAmount > 0
                ? `${t("seats.orderSummary.serviceFee")} $${serviceFeeAmount.toFixed(2)}`
                : t("seats.orderSummary.serviceFee")
            }
            variant={serviceFeeAmount > 0 ? "primary" : "outline"}
            icon="receipt"
            onPress={() => runAction(onOpenServiceFee)}
            disabled={!hasOrderItems}
          />
        </View>
        <View className="flex-1">
          <Button
            label={t("seats.adjustTotal")}
            variant="outline"
            icon="create"
            onPress={() => runAction(onOpenAdjustment)}
            disabled={!hasOrderItems}
          />
        </View>
      </View>

      <View className="mt-3 flex-row gap-2">
        <View className="flex-1">
          <Button
            label={t("seats.printOrder")}
            variant="outline"
            icon="restaurant"
            onPress={() => runAction(onPrintOrder)}
            disabled={!hasOrderItems}
          />
        </View>
        <View className="flex-1">
          <Button
            label={t("seats.printReceipt")}
            variant="outline"
            icon="print"
            onPress={() => runAction(onPrintReceipt)}
            disabled={!hasOrderItems}
          />
        </View>
      </View>

      <View className="mt-3 flex-row gap-2">
        <View className="flex-1">
          <Button
            label={t("seats.sendToKitchen")}
            variant="outline"
            icon="flame"
            onPress={() => runAction(onSendToKitchen)}
            disabled={!hasOrderItems}
          />
        </View>
        <View className="flex-1">
          <Button
            label={t("seats.splitBill")}
            variant="outline"
            icon="git-branch"
            onPress={() => runAction(onOpenSplitPayment)}
            disabled={!hasOrderItems}
          />
        </View>
      </View>

      <View className="mt-3">
        <Button
          label={t("seats.markUnpaid")}
          variant="outline"
          icon="alert-circle"
          onPress={() => runAction(onMarkUnpaid)}
          disabled={!hasOrderItems}
        />
      </View>

      <View className="mt-4">
        <Button
          label={t("seats.payNow")}
          variant="primary"
          size="lg"
          icon="card"
          onPress={() => runAction(onOpenPayment)}
          disabled={!hasOrderItems || order.status === "paid"}
        />
      </View>
    </ScrollView>
  );
}

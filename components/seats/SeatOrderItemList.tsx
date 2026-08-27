import { OrderItemRow } from "@/components/seats/order/OrderItemRow";
import type { OrderItem } from "@/components/seats/types";
import { Button } from "@/components/ui/Button";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Text, View } from "react-native";

type SeatOrderItemListProps = {
  items: OrderItem[];
  colors: (typeof Colors)["light"];
  renderOrderItem: ({ item }: { item: OrderItem }) => React.ReactElement;
  onAddItems: () => void;
};

export function SeatOrderItemList({
  items,
  colors,
  renderOrderItem,
  onAddItems,
}: SeatOrderItemListProps) {
  const { t } = useTranslation();

  const emptyComponent = (
    <View className="items-center justify-center py-20">
      <Ionicons name="cart-outline" size={64} color={colors.tabIconDefault} />
      <Text className="mt-4 text-slate-500">{t("seats.noItemsInOrder")}</Text>
    </View>
  );

  const footerComponent = (
    <Button
      label={t("seats.addItems")}
      icon="add"
      variant="ghost"
      className="mt-2 border border-dashed border-slate-300 dark:border-slate-700"
      onPress={onAddItems}
    />
  );

  return (
    <View className="h-full rounded-xl bg-white p-3 shadow-sm dark:bg-slate-900">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-bold text-slate-900 dark:text-white">
          {t("seats.itemizedReceipt")}
        </Text>
        <Text className="text-sm text-slate-500">
          {t("seats.itemsCount", { count: items.length })}
        </Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderOrderItem}
        ListEmptyComponent={emptyComponent}
        ListFooterComponent={footerComponent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        contentContainerStyle={{
          paddingBottom: 20,
          flexGrow: items.length === 0 ? 1 : undefined,
        }}
      />
    </View>
  );
}

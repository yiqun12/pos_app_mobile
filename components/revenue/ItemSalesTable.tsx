import React, { useCallback } from "react";
import { FlatList, Text, View } from "react-native";

type ItemSalesRow = {
  name: string;
  quantity: number;
  revenue: number;
};

type ItemSalesTableProps = {
  items: ItemSalesRow[];
  itemLabel: string;
  qtyLabel: string;
  revenueLabel: string;
};

const ItemSalesRowView = React.memo(function ItemSalesRowView({
  item,
}: {
  item: ItemSalesRow;
}) {
  return (
    <View className="flex-row border-b border-slate-100 py-2 dark:border-slate-800">
      <Text
        numberOfLines={1}
        className="flex-1 font-medium text-slate-900 dark:text-white"
      >
        {item.name}
      </Text>
      <Text className="w-16 text-right text-slate-600 dark:text-slate-300">
        {item.quantity}
      </Text>
      <Text className="w-24 text-right font-semibold text-slate-900 dark:text-white">
        ${item.revenue.toFixed(2)}
      </Text>
    </View>
  );
});

export function ItemSalesTable({
  items,
  itemLabel,
  qtyLabel,
  revenueLabel,
}: ItemSalesTableProps) {
  const renderItem = useCallback(
    ({ item }: { item: ItemSalesRow }) => <ItemSalesRowView item={item} />,
    []
  );

  return (
    <View>
      <View className="mb-2 flex-row border-b border-slate-100 pb-2 dark:border-slate-800">
        <Text className="flex-1 text-xs font-bold uppercase text-slate-500">
          {itemLabel}
        </Text>
        <Text className="w-16 text-right text-xs font-bold uppercase text-slate-500">
          {qtyLabel}
        </Text>
        <Text className="w-24 text-right text-xs font-bold uppercase text-slate-500">
          {revenueLabel}
        </Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.name}
        renderItem={renderItem}
        scrollEnabled={false}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={6}
        removeClippedSubviews
      />
    </View>
  );
}

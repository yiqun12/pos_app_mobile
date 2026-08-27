import { Button } from "@/components/ui/Button";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";

type ChangeDeskTarget = {
  id: string;
  name: string;
  status?: string;
  itemCount?: number;
};

type ChangeDeskModalProps = {
  visible: boolean;
  processing: boolean;
  currentTableName?: string;
  targetTables: ChangeDeskTarget[];
  colors: (typeof Colors)["light"];
  onClose: () => void;
  onSelectTarget: (target: { id: string; name: string }) => void;
};

export function ChangeDeskModal({
  visible,
  processing,
  currentTableName,
  targetTables,
  colors,
  onClose,
  onSelectTarget,
}: ChangeDeskModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!processing) onClose();
      }}
    >
      <View className="flex-1 justify-center bg-black/50 px-4">
        <View className="max-h-[80%] rounded-xl bg-white p-4 shadow-lg dark:bg-slate-900">
          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <Text className="text-lg font-bold text-slate-900 dark:text-white">
                Change Desk
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                Current: {currentTableName}
              </Text>
            </View>
            <TouchableOpacity
              disabled={processing}
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {targetTables.length === 0 ? (
            <View className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <Text className="text-center text-sm text-slate-500">
                No target desks available.
              </Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              {targetTables.map((table) => {
                const occupied =
                  table.status === "occupied" || (table.itemCount ?? 0) > 0;
                return (
                  <TouchableOpacity
                    key={table.id}
                    disabled={processing}
                    onPress={() => void onSelectTarget({ id: table.id, name: table.name })}
                    className={`mb-2 rounded-lg border p-3 ${
                      occupied
                        ? "border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/30"
                        : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                    }`}
                  >
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-base font-semibold text-slate-900 dark:text-white">
                          {table.name}
                        </Text>
                        <Text className="mt-1 text-sm text-slate-500">
                          {occupied ? "In use" : "Empty"} · {table.itemCount ?? 0} items
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={occupied ? "#f97316" : colors.tabIconDefault}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <Button
                label={processing ? "Moving..." : t("common.cancel")}
                variant="outline"
                onPress={onClose}
                disabled={processing}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

import { Button } from "@/components/ui/Button";
import { CenteredText } from "@/components/ui/CenteredText";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  confirmVariant?: "primary" | "danger";
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconContainerClassName?: string;
  loading?: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  cancelLabel,
  confirmLabel,
  confirmVariant = "danger",
  icon = "alert-circle-outline",
  iconColor = "#f97316",
  iconContainerClassName = "bg-orange-100 dark:bg-orange-900/30",
  loading = false,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const handleBackdropPress = () => {
    if (!loading) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleBackdropPress}
    >
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <View className="flex-1 items-center justify-center bg-black/50 px-5">
          <TouchableWithoutFeedback>
            <View className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
              <View className="mb-4 items-center">
                <View
                  className={`mb-3 h-14 w-14 items-center justify-center rounded-2xl ${iconContainerClassName}`}
                >
                  <Ionicons name={icon} size={28} color={iconColor} />
                </View>
                <CenteredText className="text-lg font-bold text-slate-900 dark:text-white">
                  {title}
                </CenteredText>
                <CenteredText className="mt-2 text-sm leading-5 text-slate-500 dark:text-slate-400">
                  {message}
                </CenteredText>
              </View>

              {errorMessage ? (
                <Text className="mb-3 text-center text-sm font-medium text-red-600 dark:text-red-400">
                  {errorMessage}
                </Text>
              ) : null}

              <View className="flex-row gap-3">
                <Button
                  className="flex-1"
                  variant="outline"
                  label={cancelLabel}
                  onPress={onCancel}
                  disabled={loading}
                />
                <Button
                  className="flex-1"
                  variant={confirmVariant}
                  label={confirmLabel}
                  onPress={onConfirm}
                  loading={loading}
                  disabled={loading}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

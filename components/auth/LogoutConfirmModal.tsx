import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type LogoutConfirmModalProps = {
  visible: boolean;
  isGuest: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export function LogoutConfirmModal({
  visible,
  isGuest,
  onClose,
  onConfirm,
}: LogoutConfirmModalProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setLoading(false);
      setErrorMessage(null);
    }
  }, [visible]);

  const handleConfirm = () => {
    setLoading(true);
    setErrorMessage(null);
    void onConfirm()
      .then(() => {
        onClose();
      })
      .catch((err) => {
        console.error("Logout failed:", err);
        if (isGuest) {
          setErrorMessage(t("profile.guestSignOutFailed"));
        }
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <ConfirmDialog
      visible={visible}
      title={
        isGuest ? t("profile.guestSignOutTitle") : t("profile.signOutTitle")
      }
      message={
        isGuest ? t("profile.guestSignOutMessage") : t("profile.signOutMessage")
      }
      cancelLabel={t("profile.cancel")}
      confirmLabel={
        isGuest ? t("profile.guestSignOutConfirm") : t("profile.signOut")
      }
      confirmVariant="danger"
      icon={isGuest ? "person-remove-outline" : "log-out-outline"}
      iconColor={isGuest ? "#ef4444" : "#f97316"}
      iconContainerClassName={
        isGuest
          ? "bg-red-100 dark:bg-red-900/30"
          : "bg-orange-100 dark:bg-orange-900/30"
      }
      loading={loading}
      errorMessage={errorMessage}
      onCancel={onClose}
      onConfirm={handleConfirm}
    />
  );
}

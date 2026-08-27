import { db } from "@/lib/firebase";
import { storeSubPath } from "@/lib/firestore/paths";
import { useEffect } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";

type TerminalPaymentWatcherOptions = {
  uid: string | null | undefined;
  storeId: string | null | undefined;
  paymentIntentId: string | null | undefined;
  onSucceeded: (payment: Record<string, any>) => void;
};

export function useTerminalPaymentWatcher({
  uid,
  storeId,
  paymentIntentId,
  onSucceeded,
}: TerminalPaymentWatcherOptions) {
  useEffect(() => {
    if (!uid || !storeId || !paymentIntentId) return;

    const paymentsRef = collection(db, ...storeSubPath(uid, storeId, "success_payment"));
    const successPaymentsQuery = query(
      paymentsRef,
      where("id", "==", paymentIntentId),
      where("status", "==", "succeeded")
    );

    const unsubscribe = onSnapshot(
      successPaymentsQuery,
      (snapshot) => {
        if (snapshot.docs.length === 0) return;
        onSucceeded(snapshot.docs[0].data());
      },
      (error) => {
        console.error("Error listening to terminal payment:", error);
      }
    );

    return () => unsubscribe();
  }, [onSucceeded, paymentIntentId, storeId, uid]);
}

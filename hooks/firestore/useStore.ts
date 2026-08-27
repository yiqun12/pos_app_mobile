import { useStoreDocument } from "@/context/store";
import type { AsyncResult, Store } from "@/lib/firestore/types";
import { useMemo } from "react";

/**
 * Shared store document from StoreProvider (single Firestore subscription).
 */
export function useStore(): AsyncResult<Store> {
  const { storeData, storeLoading, storeError } = useStoreDocument();

  return useMemo<AsyncResult<Store>>(
    () => ({
      data: storeData,
      loading: storeLoading,
      error: storeError,
    }),
    [storeData, storeLoading, storeError]
  );
}

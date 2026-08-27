import { useAuth } from "@/context/auth";
import { useStoreSelection } from "@/context/store";
import { subscribeSharedTableStatus } from "@/lib/firestore/shared/tableStatusSubscription";
import type { AsyncResult, TableStatus } from "@/lib/firestore/types";
import { useEffect, useState } from "react";

/**
 * Shared realtime subscription to the Table sub-collection.
 */
export function useTableStatus(): AsyncResult<TableStatus[]> {
  const { user } = useAuth();
  const userUid = user?.uid ?? null;
  const { currentStoreId } = useStoreSelection();
  const [state, setState] = useState<AsyncResult<TableStatus[]>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!userUid || !currentStoreId) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    setState((prev) =>
      prev.loading ? prev : { ...prev, loading: true, error: null }
    );

    const unsub = subscribeSharedTableStatus(
      userUid,
      currentStoreId,
      (rows) => setState({ data: rows, loading: false, error: null }),
      (err) => setState({ data: null, loading: false, error: err })
    );

    return unsub;
  }, [userUid, currentStoreId]);

  return state;
}

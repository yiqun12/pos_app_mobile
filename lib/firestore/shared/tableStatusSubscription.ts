import { subscribeTableStatus } from "@/lib/firestore/repositories/seats";
import type { TableStatus } from "@/lib/firestore/types";

type SharedEntry = {
  rows: TableStatus[];
  listeners: Set<(rows: TableStatus[]) => void>;
  unsubscribe: (() => void) | null;
};

const sharedEntries = new Map<string, SharedEntry>();

function tableStatusKey(uid: string, storeId: string) {
  return `${uid}:${storeId}`;
}

function rowsEqual(a: TableStatus[], b: TableStatus[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (
      left.id !== right.id ||
      left.name !== right.name ||
      left.status !== right.status ||
      left.itemCount !== right.itemCount
    ) {
      return false;
    }
  }
  return true;
}

export function subscribeSharedTableStatus(
  uid: string,
  storeId: string,
  listener: (rows: TableStatus[]) => void,
  onError: (err: Error) => void
): () => void {
  const key = tableStatusKey(uid, storeId);
  let entry = sharedEntries.get(key);

  if (!entry) {
    entry = {
      rows: [],
      listeners: new Set(),
      unsubscribe: subscribeTableStatus(
        uid,
        storeId,
        (rows) => {
          const current = sharedEntries.get(key);
          if (!current || rowsEqual(current.rows, rows)) return;
          current.rows = rows;
          current.listeners.forEach((notify) => notify(rows));
        },
        onError
      ),
    };
    sharedEntries.set(key, entry);
  }

  entry.listeners.add(listener);
  if (entry.rows.length > 0) {
    listener(entry.rows);
  }

  return () => {
    const current = sharedEntries.get(key);
    if (!current) return;
    current.listeners.delete(listener);
    if (current.listeners.size === 0) {
      current.unsubscribe?.();
      sharedEntries.delete(key);
    }
  };
}

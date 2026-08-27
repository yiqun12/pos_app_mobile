import { db } from "@/lib/firebase";
import { collection, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { storeSubPath } from "../paths";
import type { RawTableDoc } from "../raw-types";
import type { TableStatus } from "../types";

function parseTableDoc(
  storeId: string,
  docId: string,
  raw: RawTableDoc
): TableStatus {
  const prefix = `${storeId}-`;
  const name = docId.startsWith(prefix) ? docId.slice(prefix.length) : docId;

  let itemCount = 0;
  if (typeof raw.product === "string" && raw.product !== "[]") {
    try {
      const parsed = JSON.parse(raw.product);
      if (Array.isArray(parsed)) {
        itemCount = parsed.reduce(
          (sum: number, item: { quantity?: number }) =>
            sum + (typeof item.quantity === "number" ? item.quantity : 1),
          0
        );
      }
    } catch (error) {
      console.error("Error parsing product JSON in subscribeTableStatus:", error);
    }
  }

  return {
    id: docId,
    name,
    status: itemCount > 0 ? "occupied" : "vacant",
    itemCount,
  };
}

function tableRowEqual(a: TableStatus, b: TableStatus): boolean {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.status === b.status &&
    a.itemCount === b.itemCount
  );
}

/**
 * Subscribe to the Table sub-collection (current dine-in status of each table).
 * Uses docChanges and skips callbacks when parsed rows are unchanged.
 */
export function subscribeTableStatus(
  uid: string,
  storeId: string,
  onUpdate: (rows: TableStatus[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, ...storeSubPath(uid, storeId, "Table"));
  const rowsById = new Map<string, TableStatus>();

  return onSnapshot(
    colRef,
    (snap) => {
      let changed = false;

      for (const change of snap.docChanges()) {
        if (change.type === "removed") {
          if (rowsById.delete(change.doc.id)) {
            changed = true;
          }
          continue;
        }

        const next = parseTableDoc(
          storeId,
          change.doc.id,
          change.doc.data() as RawTableDoc
        );
        const prev = rowsById.get(change.doc.id);
        if (!prev || !tableRowEqual(prev, next)) {
          rowsById.set(change.doc.id, next);
          changed = true;
        }
      }

      if (changed) {
        onUpdate(Array.from(rowsById.values()));
      }
    },
    (err) => onError(err)
  );
}

// Write API (P1)
export async function setTableStatus(
  _uid: string,
  _storeId: string,
  _tableName: string,
  _status: TableStatus["status"]
): Promise<void> {
  throw new Error("setTableStatus not implemented (P1)");
}

import { db } from "@/lib/firebase";
import { storeSubDocPath } from "@/lib/firestore/paths";
import {
  buildTableTimingTimerKey,
  type TableTimingTimer,
} from "@/lib/pos/tableTiming";
import { formatWebDate } from "@/lib/pos/webDate";
import { doc, getDoc, setDoc } from "firebase/firestore";

function isPermissionDenied(error: unknown): boolean {
  return (
    typeof error === "object"
    && error !== null
    && "code" in error
    && (error as { code?: string }).code === "permission-denied"
  );
}

function parseTimersField(raw: unknown): TableTimingTimer[] {
  if (typeof raw !== "string" || raw.length === 0) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TableTimingTimer[]) : [];
  } catch {
    return [];
  }
}

function tableDocRef(uid: string, storeId: string, tableName: string) {
  return doc(db, ...storeSubDocPath(uid, storeId, "Table", `${storeId}-${tableName}`));
}

async function readTimersForTable(
  uid: string,
  storeId: string,
  tableName: string
): Promise<TableTimingTimer[]> {
  const snapshot = await getDoc(tableDocRef(uid, storeId, tableName));
  if (!snapshot.exists()) return [];
  return parseTimersField(snapshot.data().tableTimingTimers);
}

async function writeTimersForTable(
  uid: string,
  storeId: string,
  tableName: string,
  timers: TableTimingTimer[]
): Promise<void> {
  await setDoc(
    tableDocRef(uid, storeId, tableName),
    {
      tableTimingTimers: JSON.stringify(timers),
      date: formatWebDate(),
    },
    { merge: true }
  );
}

export async function syncTableTimingTimerToFirestore(
  uid: string,
  storeId: string,
  timer: TableTimingTimer
): Promise<void> {
  try {
    const key = buildTableTimingTimerKey(timer);
    const existing = await readTimersForTable(uid, storeId, timer.tableName);
    const next = [...existing.filter((entry) => buildTableTimingTimerKey(entry) !== key), timer];
    await writeTimersForTable(uid, storeId, timer.tableName, next);
  } catch (error) {
    if (isPermissionDenied(error)) return;
    throw error;
  }
}

export async function removeTableTimingTimerFromFirestore(
  uid: string,
  storeId: string,
  keyOrTimer: string | TableTimingTimer
): Promise<void> {
  try {
    const timer =
      typeof keyOrTimer === "string" ? parseTimerKey(keyOrTimer) : keyOrTimer;
    if (!timer) return;

    const key = buildTableTimingTimerKey(timer);
    const existing = await readTimersForTable(uid, storeId, timer.tableName);
    const next = existing.filter((entry) => buildTableTimingTimerKey(entry) !== key);
    await writeTimersForTable(uid, storeId, timer.tableName, next);
  } catch (error) {
    if (isPermissionDenied(error)) return;
    throw error;
  }
}

export async function loadTableTimingTimersFromFirestore(
  uid: string,
  storeId: string,
  tableName?: string
): Promise<TableTimingTimer[]> {
  if (!tableName) return [];
  try {
    return await readTimersForTable(uid, storeId, tableName);
  } catch (error) {
    if (isPermissionDenied(error)) return [];
    throw error;
  }
}

function parseTimerKey(key: string): TableTimingTimer | null {
  if (!key.startsWith("tableTiming:")) return null;
  const parts = key.split(":");
  if (parts.length < 5) return null;
  const [, storeId, tableName, itemId, countRaw] = parts;
  const count = Number(countRaw);
  if (!storeId || !tableName || !itemId || Number.isNaN(count)) return null;
  return {
    storeId,
    tableName,
    itemId,
    count,
    action: "No Action",
    billingRule: "RULE_6",
    timerSetAt: 0,
    durationMs: 0,
    absoluteEndTime: 0,
  };
}

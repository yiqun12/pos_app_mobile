import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";

const CUSTOMERS = "stripe_customers";

export type UserProfile = {
  phone: string;
  contactEmail: string;
};

type RawUserProfileDoc = {
  phone?: string;
  Phone?: string;
  contactEmail?: string;
  email?: string;
};

export function userDocPath(uid: string): readonly [string, string] {
  return [CUSTOMERS, uid] as const;
}

function parseUserProfile(raw: RawUserProfileDoc): UserProfile {
  return {
    phone: (raw.phone ?? raw.Phone ?? "").trim(),
    contactEmail: (raw.contactEmail ?? raw.email ?? "").trim(),
  };
}

export async function getUserProfile(uid: string): Promise<UserProfile> {
  const ref = doc(db, ...userDocPath(uid));
  const snap = await getDoc(ref);
  return parseUserProfile((snap.data() ?? {}) as RawUserProfileDoc);
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<UserProfile>
): Promise<void> {
  const ref = doc(db, ...userDocPath(uid));
  const data: Record<string, string> = {};
  if (patch.phone !== undefined) {
    data.phone = patch.phone.trim();
  }
  if (patch.contactEmail !== undefined) {
    data.contactEmail = patch.contactEmail.trim();
  }
  await setDoc(ref, data, { merge: true });
}

export function subscribeUserProfile(
  uid: string,
  onUpdate: (profile: UserProfile) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, ...userDocPath(uid));
  return onSnapshot(
    ref,
    (snap) => {
      onUpdate(parseUserProfile((snap.data() ?? {}) as RawUserProfileDoc));
    },
    (err) => onError(err)
  );
}

export function resolveDisplayEmail(
  authEmail: string | null | undefined,
  contactEmail: string | null | undefined
): string {
  const contact = contactEmail?.trim();
  if (contact) return contact;
  return authEmail?.trim() ?? "";
}

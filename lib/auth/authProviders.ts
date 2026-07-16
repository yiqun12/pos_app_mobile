import type { User as FirebaseUser } from "firebase/auth";

export function isEmailPasswordUser(user: FirebaseUser): boolean {
  return user.providerData.some((provider) => provider.providerId === "password");
}

export function getPrimaryAuthProvider(user: FirebaseUser): string {
  if (user.isAnonymous) return "anonymous";
  if (isEmailPasswordUser(user)) return "password";
  if (user.providerData.some((p) => p.providerId === "google.com")) return "google";
  if (user.providerData.some((p) => p.providerId === "apple.com")) return "apple";
  return user.providerData[0]?.providerId ?? "unknown";
}

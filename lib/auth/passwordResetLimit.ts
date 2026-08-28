import AsyncStorage from "@react-native-async-storage/async-storage";

export const PASSWORD_RESET_MAX_ATTEMPTS = 3;
export const PASSWORD_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_LIMIT_CODE = "auth/too-many-reset-requests";

const STORAGE_KEY = "password_reset_attempts_v1";

export class PasswordResetLimitError extends Error {
  code = PASSWORD_RESET_LIMIT_CODE;
  retryAt: number;

  constructor(retryAt: number) {
    super("Too many password reset requests");
    this.name = "PasswordResetLimitError";
    this.retryAt = retryAt;
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function readAttempts(): Promise<Record<string, number[]>> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number[]>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeAttempts(attempts: Record<string, number[]>) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(attempts));
}

function recentAttempts(timestamps: number[] | undefined, now: number) {
  return (timestamps ?? []).filter((timestamp) => now - timestamp < PASSWORD_RESET_WINDOW_MS);
}

export async function assertPasswordResetAllowed(email: string) {
  const key = normalizeEmail(email);
  const now = Date.now();
  const attempts = await readAttempts();
  const recent = recentAttempts(attempts[key], now);
  if (recent.length >= PASSWORD_RESET_MAX_ATTEMPTS) {
    const oldest = Math.min(...recent);
    throw new PasswordResetLimitError(oldest + PASSWORD_RESET_WINDOW_MS);
  }
}

export function formatPasswordResetRetryTime(retryAt: number, language: string) {
  const date = new Date(retryAt);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  if (language.toLowerCase().startsWith("zh")) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${hours}:${minutes}`;
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function recordPasswordResetAttempt(email: string) {
  const key = normalizeEmail(email);
  const now = Date.now();
  const attempts = await readAttempts();
  const recent = recentAttempts(attempts[key], now);
  attempts[key] = [...recent, now];
  await writeAttempts(attempts);
}

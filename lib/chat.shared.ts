import { translations, type Language } from "./translations";

export const MAX_PROMPT_LENGTH = 2_000;
export const MAX_REQUEST_BYTES = 8_192;
export const MAX_OUTPUT_LENGTH = 10_000;
export const UPSTREAM_TIMEOUT_MS = 60_000;

export const DAILY_LIMIT = 10;
export const DAILY_LOCK_WINDOW_MS = 24 * 60 * 60 * 1000;
export const LIMIT_VERSION = "2026-03-10-hardening-v1";

export const LIMIT_VERSION_STORAGE_KEY = "limitVersion";
export const MESSAGE_COUNT_STORAGE_KEY = "messageCount";
export const LOCK_TIME_STORAGE_KEY = "lockTime";
export const LAST_MESSAGE_DATE_STORAGE_KEY = "lastMessageDate";
export const CHAT_SESSION_STORAGE_KEY = "chatSessionId";

export const CHAT_RATE_LIMIT_MAX_REQUESTS = 20;
export const CHAT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

export interface ChatResponse {
  output: string;
}

export type ChatMessageKey =
  | "genericError"
  | "invalidRequest"
  | "promptTooLong"
  | "requestTooLarge"
  | "rateLimited";

export type ChatPromptValidationResult =
  | {
      ok: true;
      prompt: string;
    }
  | {
      ok: false;
      messageKey: "invalidRequest" | "promptTooLong";
    };

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ClientQuotaState {
  messageCount: number;
  lockTime: number | null;
}

export function getChatMessage(language: Language, key: ChatMessageKey): string {
  return translations[language].chat[key];
}

export function normalizeChatPrompt(value: string): string {
  return value.trim();
}

export function validateChatPrompt(value: string): ChatPromptValidationResult {
  const prompt = normalizeChatPrompt(value);

  if (!prompt) {
    return {
      ok: false,
      messageKey: "invalidRequest",
    };
  }

  if (prompt.length > MAX_PROMPT_LENGTH) {
    return {
      ok: false,
      messageKey: "promptTooLong",
    };
  }

  return {
    ok: true,
    prompt,
  };
}

export function getTodayLabel(now: Date = new Date()): string {
  return now.toDateString();
}

function parseStoredNumber(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function resetClientQuota(storage: StorageLike, now: Date = new Date()): ClientQuotaState {
  const today = getTodayLabel(now);

  storage.setItem(LIMIT_VERSION_STORAGE_KEY, LIMIT_VERSION);
  storage.setItem(MESSAGE_COUNT_STORAGE_KEY, "0");
  storage.setItem(LAST_MESSAGE_DATE_STORAGE_KEY, today);
  storage.removeItem(LOCK_TIME_STORAGE_KEY);

  return {
    messageCount: 0,
    lockTime: null,
  };
}

export function syncClientQuotaState(storage: StorageLike, now: Date = new Date()): ClientQuotaState {
  const today = getTodayLabel(now);
  const storedVersion = storage.getItem(LIMIT_VERSION_STORAGE_KEY);

  if (storedVersion !== LIMIT_VERSION) {
    return resetClientQuota(storage, now);
  }

  const storedLockTime = parseStoredNumber(storage.getItem(LOCK_TIME_STORAGE_KEY));

  if (storedLockTime !== null) {
    if (storedLockTime + DAILY_LOCK_WINDOW_MS <= now.getTime()) {
      return resetClientQuota(storage, now);
    }

    return {
      messageCount: DAILY_LIMIT,
      lockTime: storedLockTime,
    };
  }

  const storedDate = storage.getItem(LAST_MESSAGE_DATE_STORAGE_KEY);
  if (storedDate !== today) {
    return resetClientQuota(storage, now);
  }

  const storedCount = parseStoredNumber(storage.getItem(MESSAGE_COUNT_STORAGE_KEY));
  const messageCount = Math.min(Math.max(storedCount ?? 0, 0), DAILY_LIMIT);

  storage.setItem(MESSAGE_COUNT_STORAGE_KEY, String(messageCount));

  return {
    messageCount,
    lockTime: null,
  };
}

export function registerSuccessfulClientMessage(
  storage: StorageLike,
  now: Date = new Date(),
): ClientQuotaState {
  const currentState = syncClientQuotaState(storage, now);
  const nextCount = Math.min(currentState.messageCount + 1, DAILY_LIMIT);

  storage.setItem(MESSAGE_COUNT_STORAGE_KEY, String(nextCount));
  storage.setItem(LAST_MESSAGE_DATE_STORAGE_KEY, getTodayLabel(now));

  if (nextCount >= DAILY_LIMIT) {
    const lockTime = now.getTime();
    storage.setItem(LOCK_TIME_STORAGE_KEY, String(lockTime));

    return {
      messageCount: DAILY_LIMIT,
      lockTime,
    };
  }

  return {
    messageCount: nextCount,
    lockTime: null,
  };
}

export function isValidSessionId(value: string | null | undefined): value is string {
  return Boolean(value && /^[a-zA-Z0-9_-]{16,64}$/.test(value));
}

export function createClientSessionId(): string {
  const cryptoApi = globalThis.crypto;

  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 18)}`;
}

export function ensureClientSessionId(storage: StorageLike): string {
  const existing = storage.getItem(CHAT_SESSION_STORAGE_KEY);

  if (isValidSessionId(existing)) {
    return existing;
  }

  const nextSessionId = createClientSessionId();
  storage.setItem(CHAT_SESSION_STORAGE_KEY, nextSessionId);
  return nextSessionId;
}

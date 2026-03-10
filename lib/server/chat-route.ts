import { isIP } from "node:net";

import {
  CHAT_RATE_LIMIT_MAX_REQUESTS,
  CHAT_RATE_LIMIT_WINDOW_MS,
  type ChatMessageKey,
  MAX_OUTPUT_LENGTH,
  MAX_REQUEST_BYTES,
  isValidSessionId,
  validateChatPrompt,
} from "@/lib/chat.shared";

export interface ParsedChatRequest {
  prompt: string;
  sessionId: string;
}

export interface RateLimitIdentity {
  key: string;
  clientIp: string;
  source:
    | "direct-ip"
    | "trusted-forwarded"
    | "trusted-x-forwarded-for"
    | "trusted-x-real-ip"
    | "shared-fallback";
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitRequestLike {
  headers: Headers;
  ip?: string | null;
}

export class RequestTooLargeError extends Error {}

export class ChatRequestValidationError extends Error {
  messageKey: Extract<ChatMessageKey, "invalidRequest" | "promptTooLong">;
  status: number;

  constructor(
    messageKey: Extract<ChatMessageKey, "invalidRequest" | "promptTooLong">,
    status = 400,
  ) {
    super(messageKey);
    this.name = "ChatRequestValidationError";
    this.messageKey = messageKey;
    this.status = status;
  }
}

export class MemoryRateLimiter {
  private readonly entries = new Map<string, RateLimitEntry>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  check(key: string, nowMs = Date.now()): { allowed: boolean; retryAfterMs: number } {
    this.pruneExpired(nowMs);

    const existing = this.entries.get(key);
    if (!existing || existing.resetAt <= nowMs) {
      this.entries.set(key, {
        count: 1,
        resetAt: nowMs + this.windowMs,
      });

      return {
        allowed: true,
        retryAfterMs: 0,
      };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterMs: Math.max(existing.resetAt - nowMs, 0),
      };
    }

    existing.count += 1;

    return {
      allowed: true,
      retryAfterMs: 0,
    };
  }

  reset(): void {
    this.entries.clear();
  }

  private pruneExpired(nowMs: number): void {
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= nowMs) {
        this.entries.delete(key);
      }
    }
  }
}

// This limiter is intentionally in-memory and therefore only enforces limits per process.
// For multi-instance production deployments, replace it with a shared backing store.
const globalForChatRoute = globalThis as typeof globalThis & {
  __chatRateLimiter?: MemoryRateLimiter;
  __chatRateLimiterSharedFallbackWarned?: boolean;
};

const SHARED_FALLBACK_RATE_LIMIT_KEY = "shared:untrusted-runtime";
const SHARED_FALLBACK_RATE_LIMIT_WARNING =
  "Chat rate limiter is using a shared fallback bucket because this Next.js app-route runtime does not expose a trustworthy direct client IP. For internet-facing production traffic, run behind a trusted reverse proxy and set TRUST_PROXY_HEADERS=true.";

export const chatRateLimiter =
  globalForChatRoute.__chatRateLimiter ??
  new MemoryRateLimiter(CHAT_RATE_LIMIT_MAX_REQUESTS, CHAT_RATE_LIMIT_WINDOW_MS);

if (!globalForChatRoute.__chatRateLimiter) {
  globalForChatRoute.__chatRateLimiter = chatRateLimiter;
}

export function resetChatRateLimiter(): void {
  chatRateLimiter.reset();
}

export function trustProxyHeadersEnabled(value = process.env.TRUST_PROXY_HEADERS): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

function normalizeIpCandidate(value: string): string | null {
  let candidate = value.trim();

  if (!candidate) {
    return null;
  }

  if (candidate.startsWith('"') && candidate.endsWith('"')) {
    candidate = candidate.slice(1, -1);
  }

  if (candidate.startsWith("for=")) {
    candidate = candidate.slice(4);
  }

  if (candidate.startsWith("[") && candidate.includes("]")) {
    candidate = candidate.slice(1, candidate.indexOf("]"));
  } else if (candidate.includes(":") && candidate.includes(".")) {
    const [host] = candidate.split(":");
    candidate = host ?? candidate;
  }

  return isIP(candidate) ? candidate : null;
}

function extractForwardedHeaderIp(forwardedHeader: string): string | null {
  for (const forwardedEntry of forwardedHeader.split(",")) {
    for (const directive of forwardedEntry.split(";")) {
      const separatorIndex = directive.indexOf("=");
      if (separatorIndex <= 0) {
        continue;
      }

      const key = directive.slice(0, separatorIndex).trim().toLowerCase();
      if (key !== "for") {
        continue;
      }

      const value = directive.slice(separatorIndex + 1);
      const normalizedIp = normalizeIpCandidate(value);

      if (normalizedIp) {
        return normalizedIp;
      }
    }
  }

  return null;
}

function extractFirstForwardedForIp(forwardedForHeader: string): string | null {
  const [firstForwardedIp] = forwardedForHeader.split(",");
  return firstForwardedIp ? normalizeIpCandidate(firstForwardedIp) : null;
}

export function extractDirectIp(request: RateLimitRequestLike): string | null {
  return typeof request.ip === "string" ? normalizeIpCandidate(request.ip) : null;
}

export function extractTrustedProxyIp(
  requestHeaders: Headers,
): { ip: string; source: RateLimitIdentity["source"] } | null {
  const forwarded = requestHeaders.get("forwarded");
  if (forwarded) {
    const forwardedIp = extractForwardedHeaderIp(forwarded);
    if (forwardedIp) {
      return {
        ip: forwardedIp,
        source: "trusted-forwarded",
      };
    }
  }

  const forwardedFor = requestHeaders.get("x-forwarded-for");
  if (forwardedFor) {
    const forwardedForIp = extractFirstForwardedForIp(forwardedFor);
    if (forwardedForIp) {
      return {
        ip: forwardedForIp,
        source: "trusted-x-forwarded-for",
      };
    }
  }

  const realIp = requestHeaders.get("x-real-ip");
  if (realIp) {
    const realIpAddress = normalizeIpCandidate(realIp);
    if (realIpAddress) {
      return {
        ip: realIpAddress,
        source: "trusted-x-real-ip",
      };
    }
  }

  return null;
}

interface ResolveRateLimitIdentityOptions {
  trustProxyHeaders: boolean;
}

export function resolveRateLimitIdentity(
  request: RateLimitRequestLike,
  options: ResolveRateLimitIdentityOptions,
): RateLimitIdentity {
  if (options.trustProxyHeaders) {
    const trustedProxyIp = extractTrustedProxyIp(request.headers);

    if (trustedProxyIp) {
      return {
        key: `ip:${trustedProxyIp.ip}`,
        clientIp: trustedProxyIp.ip,
        source: trustedProxyIp.source,
      };
    }
  }

  const directIp = extractDirectIp(request);
  if (directIp) {
    return {
      key: `ip:${directIp}`,
      clientIp: directIp,
      source: "direct-ip",
    };
  }

  // Next.js app-route handlers on the Node runtime used by `next start` do not
  // currently populate `NextRequest.ip`. When proxy headers are not explicitly
  // trusted, there is no trustworthy per-client identity available in this boundary.
  // Fail closed into a coarse shared bucket instead of trusting spoofable headers
  // or minting a client-controlled identity.
  return {
    key: SHARED_FALLBACK_RATE_LIMIT_KEY,
    clientIp: "unknown",
    source: "shared-fallback",
  };
}

export function warnOnSharedRateLimitFallback(identity: RateLimitIdentity): void {
  if (identity.source !== "shared-fallback") {
    return;
  }

  if (globalForChatRoute.__chatRateLimiterSharedFallbackWarned) {
    return;
  }

  globalForChatRoute.__chatRateLimiterSharedFallbackWarned = true;
  console.warn(SHARED_FALLBACK_RATE_LIMIT_WARNING);
}

export async function readRequestTextWithLimit(
  request: Request,
  maxBytes = MAX_REQUEST_BYTES,
): Promise<string> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new RequestTooLargeError("Request body is too large.");
    }
  }

  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      throw new RequestTooLargeError("Request body is too large.");
    }

    text += decoder.decode(value, { stream: true });
  }

  text += decoder.decode();
  return text;
}

export function parseChatRequest(rawBody: string): ParsedChatRequest {
  let parsedBody: unknown;

  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    throw new ChatRequestValidationError("invalidRequest");
  }

  if (!parsedBody || typeof parsedBody !== "object") {
    throw new ChatRequestValidationError("invalidRequest");
  }

  const body = parsedBody as Record<string, unknown>;

  const validationResult = validateChatPrompt(
    typeof body.prompt === "string" ? body.prompt : "",
  );

  if (!validationResult.ok) {
    throw new ChatRequestValidationError(
      validationResult.messageKey,
      validationResult.messageKey === "promptTooLong" ? 413 : 400,
    );
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!isValidSessionId(sessionId)) {
    throw new ChatRequestValidationError("invalidRequest");
  }

  return {
    prompt: validationResult.prompt,
    sessionId,
  };
}

function normalizeTextOutput(value: string): string | null {
  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  return normalized.slice(0, MAX_OUTPUT_LENGTH);
}

export function normalizeUpstreamOutput(
  upstreamBody: string,
  contentType: string | null,
): string | null {
  const isJson = contentType?.includes("application/json") ?? false;
  if (!isJson) {
    return null;
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(upstreamBody);
  } catch {
    return null;
  }

  if (typeof parsedBody === "string") {
    return normalizeTextOutput(parsedBody);
  }

  if (
    parsedBody &&
    typeof parsedBody === "object" &&
    "output" in parsedBody &&
    typeof parsedBody.output === "string"
  ) {
    return normalizeTextOutput(parsedBody.output);
  }

  return null;
}

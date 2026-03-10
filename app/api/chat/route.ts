import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  ChatResponse,
  getChatMessage,
  UPSTREAM_TIMEOUT_MS,
} from "@/lib/chat.shared";
import {
  ChatRequestValidationError,
  RequestTooLargeError,
  chatRateLimiter,
  normalizeUpstreamOutput,
  parseChatRequest,
  readRequestTextWithLimit,
  resolveRateLimitIdentity,
  trustProxyHeadersEnabled,
  warnOnSharedRateLimitFallback,
} from "@/lib/server/chat-route";
import { getLanguageFromRequestHeaders } from "@/lib/server/language";

function jsonResponse(
  output: string,
  status = 200,
  headersInit?: HeadersInit,
) {
  return NextResponse.json<ChatResponse>(
    { output },
    {
      status,
      headers: headersInit,
    },
  );
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

export async function POST(request: NextRequest) {
  const language = getLanguageFromRequestHeaders(request.headers);
  const trustProxyHeaders = trustProxyHeadersEnabled();
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("Missing N8N_WEBHOOK_URL environment variable.");
    return jsonResponse(getChatMessage(language, "genericError"), 500, {
      "Cache-Control": "no-store",
    });
  }

  const rateLimitIdentity = resolveRateLimitIdentity(request, {
    trustProxyHeaders,
  });
  warnOnSharedRateLimitFallback(rateLimitIdentity);

  const rateLimit = chatRateLimiter.check(rateLimitIdentity.key);
  if (!rateLimit.allowed) {
    return jsonResponse(
      getChatMessage(language, "rateLimited"),
      429,
      {
        "Cache-Control": "no-store",
        "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000) || 1),
      },
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return jsonResponse(
        getChatMessage(language, "invalidRequest"),
        415,
        { "Cache-Control": "no-store" },
      );
    }

    const rawBody = await readRequestTextWithLimit(request);
    const { prompt, sessionId } = parseChatRequest(rawBody);

    const upstreamResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatInput: prompt, sessionId, ip: rateLimitIdentity.clientIp }),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!upstreamResponse.ok) {
      return jsonResponse(
        getChatMessage(language, "genericError"),
        502,
        { "Cache-Control": "no-store" },
      );
    }

    const upstreamBody = await upstreamResponse.text();
    const output = normalizeUpstreamOutput(
      upstreamBody,
      upstreamResponse.headers.get("content-type"),
    );

    if (!output) {
      return jsonResponse(
        getChatMessage(language, "genericError"),
        502,
        { "Cache-Control": "no-store" },
      );
    }

    return jsonResponse(output, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    if (error instanceof RequestTooLargeError) {
      return jsonResponse(
        getChatMessage(language, "requestTooLarge"),
        413,
        { "Cache-Control": "no-store" },
      );
    }

    if (error instanceof ChatRequestValidationError) {
      return jsonResponse(
        getChatMessage(language, error.messageKey),
        error.status,
        {
          "Cache-Control": "no-store",
        },
      );
    }

    if (isTimeoutError(error)) {
      return jsonResponse(
        getChatMessage(language, "genericError"),
        504,
        { "Cache-Control": "no-store" },
      );
    }

    console.error("Chat API Error:", error);
    return jsonResponse(
      getChatMessage(language, "genericError"),
      500,
      { "Cache-Control": "no-store" },
    );
  }
}

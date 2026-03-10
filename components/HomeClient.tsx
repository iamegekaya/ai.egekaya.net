"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

import { BetaPopup } from "@/components/BetaPopup";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MessageBubble } from "@/components/MessageBubble";
import { MessageCounter } from "@/components/message-counter";
import { ProfileButton } from "@/components/ProfileButton";
import { PromptInput } from "@/components/PromptInput";
import { SuggestionCards } from "@/components/SuggestionCards";
import {
  ChatResponse,
  DAILY_LIMIT,
  DAILY_LOCK_WINDOW_MS,
  ensureClientSessionId,
  getChatMessage,
  registerSuccessfulClientMessage,
  syncClientQuotaState,
  validateChatPrompt,
} from "@/lib/chat.shared";
import { getClientStorage } from "@/lib/client-storage";
import { useLanguage } from "@/lib/LanguageContext";
import {
  releaseSubmissionLock,
  tryAcquireSubmissionLock,
} from "@/lib/submission-lock";

type MessageRole = "user" | "assistant";

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
}

class ChatApiError extends Error {}

function createMessageId(): string {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isChatResponse(value: unknown): value is ChatResponse {
  return Boolean(
    value &&
      typeof value === "object" &&
      "output" in value &&
      typeof value.output === "string",
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function HomeClient() {
  const { language, t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [lockTime, setLockTime] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const submissionLockRef = useRef(false);
  const clientStorageRef = useRef(getClientStorage());
  const previousMessageCountRef = useRef(0);
  const streamingScrollFrameRef = useRef<number | null>(null);

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
  };

  useEffect(() => {
    const syncLocalState = () => {
      const nextSessionId = ensureClientSessionId(clientStorageRef.current);
      const nextQuotaState = syncClientQuotaState(clientStorageRef.current, new Date());

      startTransition(() => {
        setSessionId(nextSessionId);
        setMessageCount(nextQuotaState.messageCount);
        setLockTime(nextQuotaState.lockTime);
      });
    };

    syncLocalState();

    const intervalId = window.setInterval(syncLocalState, 60_000);
    window.addEventListener("focus", syncLocalState);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", syncLocalState);
    };
  }, []);

  const trailingMessage = messages[messages.length - 1] ?? null;
  const hasStreamingMessage =
    Boolean(streamingMessageId) && trailingMessage?.id === streamingMessageId;
  const committedMessages = useMemo(
    () => (hasStreamingMessage ? messages.slice(0, -1) : messages),
    [hasStreamingMessage, messages],
  );

  useEffect(() => {
    if (!lockTime) {
      return;
    }

    const unlockDelay = lockTime + DAILY_LOCK_WINDOW_MS - Date.now();
    if (unlockDelay <= 0) {
      const nextQuotaState = syncClientQuotaState(clientStorageRef.current, new Date());
      setMessageCount(nextQuotaState.messageCount);
      setLockTime(nextQuotaState.lockTime);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      const nextQuotaState = syncClientQuotaState(clientStorageRef.current, new Date());
      setMessageCount(nextQuotaState.messageCount);
      setLockTime(nextQuotaState.lockTime);
    }, unlockDelay + 50);

    return () => window.clearTimeout(timeoutId);
  }, [lockTime]);

  useEffect(() => {
    const previousMessageCount = previousMessageCountRef.current;

    if (messages.length > previousMessageCount) {
      scrollToBottom(previousMessageCount === 0 ? "auto" : "smooth");
    }

    previousMessageCountRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    if (!streamingMessageId || !streamingContent) {
      if (streamingScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(streamingScrollFrameRef.current);
        streamingScrollFrameRef.current = null;
      }
      return;
    }

    if (streamingScrollFrameRef.current !== null) {
      return;
    }

    streamingScrollFrameRef.current = window.requestAnimationFrame(() => {
      streamingScrollFrameRef.current = null;
      scrollToBottom("auto");
    });
  }, [streamingContent, streamingMessageId]);

  useEffect(() => {
    return () => {
      if (streamingScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(streamingScrollFrameRef.current);
      }
    };
  }, []);

  const commitAssistantMessage = (messageId: string, content: string) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === messageId
          ? { ...message, content }
          : message,
      ),
    );
  };

  const streamText = async (text: string) => {
    const chunkSize = Math.min(Math.max(Math.ceil(text.length / 60), 6), 36);

    for (let index = chunkSize; index < text.length + chunkSize; index += chunkSize) {
      setStreamingContent(text.slice(0, index));
      await sleep(16);
    }
  };

  const handleSubmit = async (input: string) => {
    if (isLoading || messageCount >= DAILY_LIMIT || lockTime) {
      return;
    }

    const validationResult = validateChatPrompt(input);
    if (!validationResult.ok) {
      return;
    }
    const prompt = validationResult.prompt;

    if (!tryAcquireSubmissionLock(submissionLockRef)) {
      return;
    }

    let assistantMessageId: string | null = null;

    try {
      const nextSessionId = sessionId ?? ensureClientSessionId(clientStorageRef.current);
      if (!sessionId) {
        setSessionId(nextSessionId);
      }

      const userMessage: ChatMessage = {
        id: createMessageId(),
        role: "user",
        content: prompt,
      };

      const nextAssistantMessageId = createMessageId();
      assistantMessageId = nextAssistantMessageId;
      setStreamingMessageId(nextAssistantMessageId);
      setStreamingContent("");

      setMessages((prev) => [
        ...prev,
        userMessage,
        { id: nextAssistantMessageId, role: "assistant", content: "" },
      ]);
      setIsLoading(true);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, sessionId: nextSessionId }),
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      const output = isChatResponse(payload) ? payload.output.trim() : "";
      if (!response.ok || !output) {
        throw new ChatApiError(output || getChatMessage(language, "genericError"));
      }

      const nextQuotaState = registerSuccessfulClientMessage(clientStorageRef.current, new Date());
      setMessageCount(nextQuotaState.messageCount);
      setLockTime(nextQuotaState.lockTime);

      await streamText(output);
      commitAssistantMessage(assistantMessageId, output);
      setStreamingMessageId(null);
      setStreamingContent("");
    } catch (error) {
      const fallbackMessage =
        error instanceof ChatApiError && error.message
          ? error.message
          : getChatMessage(language, "genericError");

      if (assistantMessageId) {
        commitAssistantMessage(assistantMessageId, fallbackMessage);
      }

      setStreamingMessageId(null);
      setStreamingContent("");
    } finally {
      releaseSubmissionLock(submissionLockRef);
      setIsLoading(false);
    }
  };

  return (
    <main className="flex h-full flex-col bg-background font-inter relative">
      <BetaPopup />
      <ProfileButton />

      <div className="absolute right-4 top-4 z-50 flex flex-row items-center gap-3">
        <LanguageSwitcher />
        <MessageCounter count={messageCount} limit={DAILY_LIMIT} lockTime={lockTime} />
      </div>

      <div className="flex-1 overflow-y-auto pb-32 pt-10">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center space-y-8">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center space-y-6 text-center"
              >
                <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-border shadow-2xl">
                  <Image
                    src="/profile.jpg"
                    alt="Ege Kaya"
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
                <div className="space-y-2">
                  <h1 className="text-4xl font-semibold tracking-tight text-foreground">
                    {t.welcome.title}
                  </h1>
                  <p className="text-lg text-muted-foreground">
                    {t.welcome.subtitle}
                  </p>
                </div>
              </motion.div>
              <SuggestionCards
                onSelect={handleSubmit}
                disabled={isLoading || messageCount >= DAILY_LIMIT || Boolean(lockTime)}
              />
            </div>
          ) : (
            <div className="flex flex-col space-y-6 py-4">
              {committedMessages.map((message) => (
                <MessageBubble
                  key={message.id}
                  role={message.role}
                  content={message.content}
                />
              ))}
              {hasStreamingMessage && trailingMessage && (
                <MessageBubble
                  key={trailingMessage.id}
                  role={trailingMessage.role}
                  content={streamingContent || trailingMessage.content}
                />
              )}
              {isLoading && messages[messages.length - 1]?.role === "assistant" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-2 p-4 text-sm text-muted-foreground"
                >
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground delay-75" />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground delay-150" />
                </motion.div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-background via-background to-transparent pb-6 pt-10">
        <PromptInput
          onSubmit={handleSubmit}
          isLoading={isLoading}
          disabled={messageCount >= DAILY_LIMIT || Boolean(lockTime)}
        />
      </div>
    </main>
  );
}

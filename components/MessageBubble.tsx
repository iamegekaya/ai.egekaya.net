"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import { cn } from "@/lib/utils";
import Image from "next/image";

interface MessageBubbleProps {
    role: "user" | "assistant";
    content: string;
}

const markdownComponents: Components = {
    a({ href, children, ...props }) {
        const isSafeLink = typeof href === "string" && /^(https?:\/\/|mailto:)/i.test(href);

        if (!isSafeLink || !href) {
            return <span>{children}</span>;
        }

        return (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                {children}
            </a>
        );
    },
    img({ alt }) {
        if (!alt) {
            return null;
        }

        return (
            <span className="text-[var(--muted-foreground)]" role="note">
                [Image: {alt}]
            </span>
        );
    },
};

function MessageBubbleComponent({ role, content }: MessageBubbleProps) {
    const isUser = role === "user";

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={cn(
                "flex w-full items-start gap-4",
                isUser ? "justify-end" : "justify-start"
            )}
        >
            {!isUser && (
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-[var(--surface)]">
                    <Image src="/profile.jpg" alt="AI" fill className="object-cover" />
                </div>
            )}

            <div
                className={cn(
                    "max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed shadow-md border",
                    isUser
                        ? "rounded-tr-sm border-transparent bg-[var(--user-bubble-bg)] text-[var(--user-bubble-fg)]"
                        : "rounded-tl-sm border-border bg-[var(--assistant-bubble-bg)] text-[var(--assistant-bubble-fg)]"
                )}
            >
                <div className="ui-prose prose max-w-none break-words">
                    <ReactMarkdown components={markdownComponents}>{content}</ReactMarkdown>
                </div>
            </div>

            {isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-transparent bg-[var(--user-bubble-bg)] text-[var(--user-bubble-fg)]">
                    <User size={16} />
                </div>
            )}
        </motion.div>
    );
}

export const MessageBubble = memo(MessageBubbleComponent);

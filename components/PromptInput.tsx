"use client";

import { useState, useRef, useEffect } from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/LanguageContext";
import {
    getChatMessage,
    MAX_PROMPT_LENGTH,
    validateChatPrompt,
} from "@/lib/chat.shared";

type ValidationErrorKey = Exclude<
    ReturnType<typeof validateChatPrompt>,
    { ok: true }
>["messageKey"];

interface PromptInputProps {
    onSubmit: (message: string) => void;
    isLoading: boolean;
    disabled?: boolean;
}

export function PromptInput({ onSubmit, isLoading, disabled }: PromptInputProps) {
    const { language, t } = useLanguage();
    const [input, setInput] = useState("");
    const [validationErrorKey, setValidationErrorKey] = useState<ValidationErrorKey | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const isComposingRef = useRef(false);
    const inputLabelId = "chat-composer-label";
    const inputHintId = "chat-composer-hint";
    const inputErrorId = "chat-composer-error";

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = "inherit";
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [input]);

    const validationError = validationErrorKey ? getChatMessage(language, validationErrorKey) : null;

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (isLoading || disabled) return;

        const validationResult = validateChatPrompt(input);
        if (!validationResult.ok) {
            setValidationErrorKey(validationResult.messageKey);
            return;
        }

        onSubmit(validationResult.prompt);
        setInput("");
        setValidationErrorKey(null);
        if (textareaRef.current) {
            textareaRef.current.style.height = "inherit";
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        const isImeComposing =
            e.nativeEvent.isComposing ||
            isComposingRef.current ||
            (typeof (e.nativeEvent as KeyboardEvent).keyCode === "number" &&
                (e.nativeEvent as KeyboardEvent).keyCode === 229);

        if (isImeComposing) {
            return;
        }

        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto px-4 pb-6">
            <form
                onSubmit={handleSubmit}
                aria-labelledby={inputLabelId}
                className={cn(
                    "ui-glass relative flex items-end gap-2 rounded-[26px] p-3 transition-all duration-300",
                    "focus-within:border-foreground/20",
                    disabled && "opacity-50 cursor-not-allowed"
                )}
            >
                <label id={inputLabelId} htmlFor="chat-composer" className="sr-only">
                    {t.input.label}
                </label>
                <textarea
                    id="chat-composer"
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => {
                        setInput(e.target.value);
                        if (validationErrorKey) {
                            setValidationErrorKey(null);
                        }
                    }}
                    onCompositionStart={() => {
                        isComposingRef.current = true;
                    }}
                    onCompositionEnd={() => {
                        isComposingRef.current = false;
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={t.input.placeholder}
                    rows={1}
                    maxLength={MAX_PROMPT_LENGTH}
                    aria-describedby={inputHintId}
                    aria-errormessage={validationError ? inputErrorId : undefined}
                    aria-invalid={Boolean(validationError)}
                    className="flex-1 max-h-48 min-h-[24px] w-full resize-none bg-transparent px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed font-sans"
                    disabled={isLoading || disabled}
                    style={{ lineHeight: '1.5' }}
                />
                <button
                    type="submit"
                    aria-label={t.input.submitLabel}
                    disabled={!input.trim() || isLoading || disabled}
                    className={cn(
                        "mb-1 mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] transition-all hover:opacity-90 disabled:opacity-0 disabled:scale-75",
                        isLoading && "opacity-50 cursor-wait"
                    )}
                >
                    <SendHorizontal size={18} />
                </button>
            </form>
            <div id={inputHintId} className="mt-3 text-center text-xs text-muted-foreground font-light flex flex-col gap-1">
                {validationError && (
                    <div id={inputErrorId} className="text-sm font-medium text-red-500">
                        {validationError}
                    </div>
                )}
                <div>
                    {t.input.disclaimer} | <a href={t.input.contactUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground transition-colors">{t.input.contact}</a>
                </div>
                <div className="text-[11px] opacity-70">
                    {t.input.copyright}
                </div>
            </div>
        </div>
    );
}

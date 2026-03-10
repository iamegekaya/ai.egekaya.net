"use client";

import { motion } from "framer-motion";

import { useLanguage } from "@/lib/LanguageContext";

interface SuggestionCardsProps {
    onSelect: (text: string) => void;
    disabled?: boolean;
}

export function SuggestionCards({ onSelect, disabled }: SuggestionCardsProps) {
    const { t } = useLanguage();

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl px-4">
            {t.suggestions.map((text, idx) => (
                <motion.button
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    disabled={disabled}
                    onClick={() => onSelect(text)}
                    className="ui-surface ui-surface-hover group flex flex-col items-start rounded-xl p-4 text-left disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span className="text-sm text-foreground/85 group-hover:text-foreground">
                        {text}
                    </span>
                </motion.button>
            ))}
        </div>
    );
}

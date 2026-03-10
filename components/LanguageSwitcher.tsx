"use client";

import { useLanguage } from "@/lib/LanguageContext";

export function LanguageSwitcher() {
    const { language, setLanguage } = useLanguage();

    return (
        <button
            onClick={() => setLanguage(language === "tr" ? "en" : "tr")}
            className="ui-glass ui-glass-hover rounded-full px-3 py-1.5 text-sm font-medium text-foreground active:scale-95"
        >
            {language === "tr" ? "EN" : "TR"}
        </button>
    );
}

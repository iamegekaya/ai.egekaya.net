"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { getClientStorage } from "./client-storage";
import {
    persistLanguagePreference,
    syncLanguageDocumentState,
    LANGUAGE_PREFERENCE_STORAGE_KEY,
} from "./language";
import { Language, translations } from "./translations";

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: typeof translations.tr;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({
    children,
    initialLanguage,
}: {
    children: React.ReactNode;
    initialLanguage: Language;
}) {
    const [language, setLanguage] = useState<Language>(initialLanguage);
    const clientStorageRef = useRef(getClientStorage());

    useEffect(() => {
        setLanguage(initialLanguage);
    }, [initialLanguage]);

    useEffect(() => {
        syncLanguageDocumentState(language);
        persistLanguagePreference(language);
        clientStorageRef.current.setItem(LANGUAGE_PREFERENCE_STORAGE_KEY, language);
    }, [language]);

    const handleSetLanguage = (lang: Language) => {
        setLanguage(lang);
    };

    const value = {
        language,
        setLanguage: handleSetLanguage,
        t: translations[language],
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error("useLanguage must be used within a LanguageProvider");
    }
    return context;
}

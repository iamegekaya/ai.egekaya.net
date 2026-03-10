import { translations, type Language } from "./translations";

export const DEFAULT_LANGUAGE: Language = "tr";
export const LANGUAGE_PREFERENCE_COOKIE_NAME = "language";
export const LANGUAGE_PREFERENCE_STORAGE_KEY = "language";
const LANGUAGE_PREFERENCE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isLanguage(value: string | null | undefined): value is Language {
  return value === "tr" || value === "en";
}

export function detectLanguageFromAcceptLanguage(
  acceptLanguageHeader: string | null | undefined,
): Language {
  if (!acceptLanguageHeader) {
    return DEFAULT_LANGUAGE;
  }

  const weightedLanguages = acceptLanguageHeader
    .split(",")
    .map((entry, index) => {
      const [rawTag, ...rawParams] = entry.split(";");
      const tag = rawTag?.trim().toLowerCase() ?? "";
      let quality = 1;

      for (const param of rawParams) {
        const [rawKey, rawValue] = param.split("=");
        if (rawKey?.trim() !== "q") {
          continue;
        }

        const parsedQuality = Number.parseFloat(rawValue ?? "");
        if (Number.isFinite(parsedQuality)) {
          quality = parsedQuality;
        }
      }

      return {
        tag,
        quality,
        index,
      };
    })
    .filter((entry) => entry.tag.length > 0)
    .sort((left, right) => {
      if (right.quality !== left.quality) {
        return right.quality - left.quality;
      }

      return left.index - right.index;
    });

  for (const candidate of weightedLanguages) {
    const baseLanguage = candidate.tag.split("-")[0];
    if (isLanguage(baseLanguage)) {
      return baseLanguage;
    }
  }

  return DEFAULT_LANGUAGE;
}

export function resolveLanguagePreference({
  cookieLanguage,
  acceptLanguage,
}: {
  cookieLanguage?: string | null;
  acceptLanguage?: string | null;
}): Language {
  if (isLanguage(cookieLanguage)) {
    return cookieLanguage;
  }

  return detectLanguageFromAcceptLanguage(acceptLanguage);
}

export function persistLanguagePreference(language: Language): void {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${LANGUAGE_PREFERENCE_COOKIE_NAME}=${language}; Path=/; Max-Age=${LANGUAGE_PREFERENCE_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
}

export function syncLanguageDocumentState(language: Language): void {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.lang = language;
  document.title = translations[language].meta.title;

  const descriptionElement = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );

  if (descriptionElement) {
    descriptionElement.content = translations[language].meta.description;
  }
}


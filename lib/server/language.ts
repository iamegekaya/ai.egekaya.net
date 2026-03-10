import { cookies, headers } from "next/headers";

import {
  LANGUAGE_PREFERENCE_COOKIE_NAME,
  resolveLanguagePreference,
} from "@/lib/language";
import type { Language } from "@/lib/translations";

function getCookieValue(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }

  for (const cookiePart of cookieHeader.split(";")) {
    const [rawName, ...rawValueParts] = cookiePart.split("=");
    if (rawName?.trim() !== name) {
      continue;
    }

    return rawValueParts.join("=").trim() || null;
  }

  return null;
}

export async function getRequestLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const headerStore = await headers();

  return resolveLanguagePreference({
    cookieLanguage: cookieStore.get(LANGUAGE_PREFERENCE_COOKIE_NAME)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
}

export function getLanguageFromRequestHeaders(requestHeaders: Headers): Language {
  return resolveLanguagePreference({
    cookieLanguage: getCookieValue(
      requestHeaders.get("cookie"),
      LANGUAGE_PREFERENCE_COOKIE_NAME,
    ),
    acceptLanguage: requestHeaders.get("accept-language"),
  });
}

import Link from "next/link";

import { getRequestLanguage } from "@/lib/server/language";

const notFoundCopy = {
  en: {
    title: "Page not found",
    description: "The page you requested could not be found.",
    linkLabel: "Return home",
  },
  tr: {
    title: "Sayfa bulunamadi",
    description: "Istediginiz sayfa bulunamadi.",
    linkLabel: "Ana sayfaya don",
  },
} as const;

export default async function NotFoundPage() {
  const language = await getRequestLanguage();
  const copy = notFoundCopy[language];

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="ui-glass max-w-md rounded-3xl px-8 py-10 text-center">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
          404
        </p>
        <h1 className="mt-4 text-3xl font-semibold">{copy.title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {copy.description}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90"
        >
          {copy.linkLabel}
        </Link>
      </div>
    </main>
  );
}

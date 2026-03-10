import type { Metadata } from "next";
import { LanguageProvider } from "@/lib/LanguageContext";
import { getRequestLanguage } from "@/lib/server/language";
import { translations } from "@/lib/translations";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();
  const { meta } = translations[language];

  return {
    title: meta.title,
    description: meta.description,
    icons: {
      icon: "/profile.jpg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = await getRequestLanguage();

  return (
    <html lang={language} className="h-full">
      <body className="h-full flex flex-col bg-background text-foreground antialiased">
        <LanguageProvider initialLanguage={language}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

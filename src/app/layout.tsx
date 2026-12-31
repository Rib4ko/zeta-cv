import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { AUTOSAVE_KEY } from "@/lib/autosave";
import { getDirection, MESSAGES } from "@/lib/i18n";
import { getUiLanguage } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = MESSAGES[await getUiLanguage()].site;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | Zeta CV" },
    description,
    openGraph: { title, description, siteName: "Zeta CV", type: "website" },
    twitter: { card: "summary_large_image" },
    // Proves to Google Search Console whose site this is. Without it the access is lost.
    verification: { google: "fAFrvYbVnlxlUySfRGdBePC5_PzIan4f-qQ7EiiOszk" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f2f2f7",
};

const MARK_RETURNING = `try{if(localStorage.getItem(${JSON.stringify(AUTOSAVE_KEY)}))document.documentElement.classList.add("zeta-returning")}catch{}`;
const QUEUE_VISITS = "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getUiLanguage();
  return (
    // The first script adds a class to <html> before React starts.
    <html lang={lang} dir={getDirection(lang)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MARK_RETURNING }} />
        {process.env.VERCEL && <script dangerouslySetInnerHTML={{ __html: QUEUE_VISITS }} />}
      </head>
      <body className="min-h-dvh">
        {children}
        {process.env.VERCEL && <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { getDirection } from "@/lib/i18n";
import { getUiLanguage } from "@/lib/i18n/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zeta CV",
  description: "Créez votre CV en français, en arabe ou en anglais, et téléchargez-le en PDF.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f2f2f7",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getUiLanguage();
  return (
    <html lang={lang} dir={getDirection(lang)}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

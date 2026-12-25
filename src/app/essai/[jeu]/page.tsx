import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrialApp } from "@/components/play/Trial";
import { I18nProvider } from "@/lib/i18n/context";
import { getUiLanguage } from "@/lib/i18n/server";
import { isGame } from "@/lib/play/game";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params;
  if (!isGame(jeu)) notFound();
  return (
    <I18nProvider initial={await getUiLanguage()}>
      <TrialApp game={jeu} />
    </I18nProvider>
  );
}

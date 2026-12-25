import type { Metadata } from "next";
import { TrialMenu } from "@/components/play/Trial";
import { I18nProvider } from "@/lib/i18n/context";
import { PLAY_MESSAGES } from "@/lib/i18n/play";
import { getUiLanguage } from "@/lib/i18n/server";

/** For choosing between three games. Nothing links here, and search engines are asked to stay out. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: PLAY_MESSAGES[await getUiLanguage()].trial.title, robots: { index: false, follow: false } };
}

export default async function Page() {
  return (
    <I18nProvider initial={await getUiLanguage()}>
      <TrialMenu />
    </I18nProvider>
  );
}

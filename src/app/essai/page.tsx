import type { Metadata } from "next";
import { TrialApp } from "@/components/trial/Trial";
import { I18nProvider } from "@/lib/i18n/context";
import { getUiLanguage } from "@/lib/i18n/server";

/** For trying Karim before visitors see him. Nothing links here, and search engines are asked to stay out. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page() {
  return (
    <I18nProvider initial={await getUiLanguage()}>
      <TrialApp />
    </I18nProvider>
  );
}

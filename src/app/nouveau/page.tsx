import type { Metadata } from "next";
import { CvApp } from "@/components/CvApp";
import { I18nProvider } from "@/lib/i18n/context";
import { getUiLanguage } from "@/lib/i18n/server";

/** The simpler app, for the people who test it. Search engines should not send anybody here yet. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page() {
  return (
    <I18nProvider initial={await getUiLanguage()}>
      <CvApp guided />
    </I18nProvider>
  );
}

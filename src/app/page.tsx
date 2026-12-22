import { CvApp } from "@/components/CvApp";
import { I18nProvider } from "@/lib/i18n/context";
import { getUiLanguage } from "@/lib/i18n/server";

export default async function Page() {
  return (
    <I18nProvider initial={await getUiLanguage()}>
      <CvApp />
    </I18nProvider>
  );
}

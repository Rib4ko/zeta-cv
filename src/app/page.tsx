import { CvApp } from "@/components/CvApp";
import { JsonLd } from "@/components/JsonLd";
import { AUTHOR_DATA } from "@/lib/author";
import { MESSAGES } from "@/lib/i18n";
import { I18nProvider } from "@/lib/i18n/context";
import { getUiLanguage } from "@/lib/i18n/server";
import { homeMetadata, SITE_URL } from "@/lib/site";

export const metadata = homeMetadata("fr");

/** Also the page of /ar and /en. */
export default async function Page() {
  const lang = await getUiLanguage();
  return (
    <I18nProvider initial={lang}>
      <JsonLd
        data={{
          "@type": "WebApplication",
          name: "Nobda",
          // The name in Arabic, and the name until January 2027.
          alternateName: ["نبذة", "Zeta CV"],
          url: SITE_URL,
          description: MESSAGES[lang].site.description,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          inLanguage: ["fr", "ar", "en"],
          offers: { "@type": "Offer", price: "0", priceCurrency: "MAD" },
          creator: AUTHOR_DATA,
        }}
      />
      <CvApp />
    </I18nProvider>
  );
}

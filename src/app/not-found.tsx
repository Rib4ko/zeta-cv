import { SiteHeader } from "@/components/SiteHeader";
import { MESSAGES } from "@/lib/i18n";
import { getUiLanguage } from "@/lib/i18n/server";
import { HOMES } from "@/lib/site";

export default async function NotFound() {
  const lang = await getUiLanguage();
  const t = MESSAGES[lang];
  return (
    <>
      <SiteHeader home={HOMES[lang]} />
      <main className="mx-auto max-w-[680px] px-4 pb-16 pt-8">
        <h1 className="text-[30px] font-bold leading-[1.2] text-balance">{t.site.lost}</h1>
        <p className="mt-2 text-[17px] leading-snug text-ink-2">{t.site.lostText}</p>
        <a href={HOMES[lang]} className="mt-6 flex min-h-[50px] items-center justify-center rounded-[14px] bg-tint px-5 text-[17px] font-semibold text-white hover:bg-tint-press sm:max-w-[320px]">
          {t.site.make}
        </a>
      </main>
    </>
  );
}

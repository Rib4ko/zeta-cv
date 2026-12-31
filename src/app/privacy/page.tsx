import type { Metadata } from "next";
import Link from "next/link";
import { MadeBy } from "@/components/MadeBy";
import { CONTACT_URL } from "@/lib/contact";
import { MESSAGES } from "@/lib/i18n";
import { getUiLanguage } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: MESSAGES[await getUiLanguage()].privacy.title };
}

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const { privacy: t, site } = MESSAGES[await getUiLanguage()];
  return (
    <main className="mx-auto max-w-[680px] px-4 pb-16 pt-5 lg:pt-10">
      <Link href={from === "nouveau" ? "/nouveau" : "/"} className="-ms-2 inline-flex min-h-11 items-center rounded-[10px] px-2 text-[17px] text-tint">
        {t.home}
      </Link>
      <h1 className="mt-2 text-[30px] font-bold leading-[1.2] text-balance lg:text-[34px]">{t.title}</h1>
      <p className="mt-2 text-[17px] leading-snug text-ink-2">{t.intro}</p>
      {t.parts.map(({ title, text }) => (
        <section key={title} className="mt-7">
          <h2 className="text-[20px] font-semibold">{title}</h2>
          <p className="mt-1.5 text-[17px] leading-relaxed">{text}</p>
        </section>
      ))}
      {CONTACT_URL && (
        <a href={CONTACT_URL} className="mt-7 inline-flex min-h-11 items-center text-[17px] font-semibold text-tint">
          {t.contact}
        </a>
      )}
      <MadeBy label={site.madeBy} className="mt-9 text-[15px] leading-snug text-ink-2" />
    </main>
  );
}

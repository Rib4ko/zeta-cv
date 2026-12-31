import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyText } from "@/components/CopyText";
import { JsonLd } from "@/components/JsonLd";
import { MadeBy } from "@/components/MadeBy";
import { SiteHeader } from "@/components/SiteHeader";
import { AUTHOR_DATA } from "@/lib/author";
import { findGuide, GUIDE_WORDS, GUIDES, inEachLanguage, type GuidePart } from "@/lib/guides";
import { MESSAGES } from "@/lib/i18n";
import { HOMES, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ guide: string[] }> };

const guideOf = async ({ params }: Props) => findGuide(`/${(await params).guide.join("/")}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const guide = await guideOf(props);
  if (!guide) return {};
  const { title, description, path } = guide;
  return {
    title,
    description,
    alternates: { canonical: path, ...(guide.twin && { languages: inEachLanguage(guide) }) },
    openGraph: { title, description, url: path, siteName: "Zeta CV", type: "article", images: "/opengraph-image.png" },
  };
}

const LINK = "inline-flex min-h-11 items-center text-[17px] text-tint underline underline-offset-2";

export default async function GuidePage(props: Props) {
  const guide = await guideOf(props);
  if (!guide) notFound();
  const { lang, example } = guide;
  const words = GUIDE_WORDS[lang];
  const picture = `/exemples/${example.file}.webp`;
  const others = GUIDES.filter((other) => other.lang === lang && other !== guide);
  return (
    <>
      <JsonLd
        data={{
          "@type": "Article",
          headline: guide.heading,
          description: guide.description,
          inLanguage: lang,
          dateModified: guide.updated,
          image: SITE_URL + picture,
          mainEntityOfPage: SITE_URL + guide.path,
          author: AUTHOR_DATA,
        }}
      />
      <SiteHeader home={HOMES[lang]} />
      <main className="mx-auto max-w-[680px] px-4 pb-14 pt-6 lg:pt-10">
        <h1 className="text-[30px] font-bold leading-[1.2] text-balance rtl:leading-[1.35] lg:text-[36px]">{guide.heading}</h1>
        <p className="mt-3 text-[18px] leading-snug text-ink-2 text-pretty">{guide.intro}</p>
        <Make lang={lang} />

        <figure className="mt-8">
          <a href={`/exemples/${example.file}.pdf`} target="_blank" className="block">
            <img
              src={picture}
              alt={example.alt}
              width={1000}
              height={1414}
              fetchPriority="high"
              className="h-auto w-full rounded-[6px] bg-surface shadow-[0_10px_36px_rgb(0_0_0/0.13)]"
            />
          </a>
          <figcaption className="mt-3 text-[14px] leading-snug text-ink-2">
            <a href={`/exemples/${example.file}.pdf`} target="_blank" className={LINK}>
              {words.pdf}
            </a>
            <span className="block">{words.invented}</span>
          </figcaption>
        </figure>

        {guide.parts.map((part) => (
          <Part key={part.title} part={part} words={words} />
        ))}

        <section className="mt-10">
          <h2 className="text-[23px] font-bold leading-tight">{words.questions}</h2>
          {guide.questions.map(([question, answer]) => (
            <div key={question} className="mt-4">
              <h3 className="text-[18px] font-semibold leading-snug">{question}</h3>
              <p className="mt-1 text-[17px] leading-relaxed">{answer}</p>
            </div>
          ))}
        </section>
        <Make lang={lang} />

        {(others.length > 0 || guide.twin) && (
          <nav aria-labelledby="others" className="mt-10">
            <h2 id="others" className="text-[20px] font-bold">{words.others}</h2>
            <ul className="mt-1">
              {others.map((other) => (
                <li key={other.path}>
                  <a href={other.path} className={LINK}>{other.label}</a>
                </li>
              ))}
              {guide.twin && (
                <li>
                  <a href={guide.twin} lang={lang === "fr" ? "ar" : "fr"} className={LINK}>{words.twin}</a>
                </li>
              )}
            </ul>
          </nav>
        )}
        <footer className="mt-10 border-t border-line pt-4 text-[14px] leading-snug text-ink-2">
          <MadeBy label={MESSAGES[lang].site.madeBy} />
          <a href="/privacy" className="inline-block py-2 text-tint underline underline-offset-2">{words.privacy}</a>
        </footer>
      </main>
    </>
  );
}

/** The way into the app, right at its two choices. */
function Make({ lang }: { lang: keyof typeof GUIDE_WORDS }) {
  return (
    <div className="mt-6 sm:max-w-[340px]">
      <a href={`${HOMES[lang]}#start`} className="flex min-h-[52px] items-center justify-center rounded-[14px] bg-tint px-5 text-center text-[17px] font-semibold text-white hover:bg-tint-press">
        {GUIDE_WORDS[lang].make}
      </a>
      <p className="mt-2 text-center text-[14px] text-ink-2">{GUIDE_WORDS[lang].makeNote}</p>
    </div>
  );
}

function Part({ part, words }: { part: GuidePart; words: { copy: string; copied: string } }) {
  const List = part.steps ? "ol" : "ul";
  return (
    <section className="mt-9">
      <h2 className="text-[23px] font-bold leading-tight rtl:leading-snug">{part.title}</h2>
      {part.text && <p className="mt-2 text-[17px] leading-relaxed">{part.text}</p>}
      {part.items && (
        <List className={`mt-3 space-y-2 ps-6 text-[17px] leading-snug marker:font-semibold marker:text-tint ${part.steps ? "list-decimal" : "list-disc"}`}>
          {part.items.map((item) => (
            <li key={item} className="ps-1">{item}</li>
          ))}
        </List>
      )}
      {part.copy && <CopyText lines={part.copy} copy={words.copy} copied={words.copied} />}
    </section>
  );
}

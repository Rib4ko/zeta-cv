import { hasText } from "./edit-resume";
import type { ResumeDocument } from "./schema";
import { mentions, plain } from "./utils";

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * Only the digits of each number, so "2.4M" and "2,4 M" or "42%" and "٤٢٪" count as the same one
 * after a translation. Plain years are left out.
 */
export function numbersIn(text: string): string[] {
  const latin = text.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  return (latin.match(/\d+(?:[.,\u202f\u00a0 ]\d{3}\b)*(?:[.,]\d+)?/g) ?? [])
    .map((n) => n.replace(/\D/g, ""))
    .filter((n) => !/^(19|20)\d{2}$/.test(n));
}

/** Words that make a claim smaller. Losing them turns "I sometimes help" into "I am in charge". */
const MODEST: { said: RegExp; kept: RegExp; word: string }[] = [
  {
    word: "only sometimes",
    said: /des fois|parfois|quelquefois|de temps en temps|occasionnel|ponctuel|sometimes|occasional|from time to time|أحيان/i,
    kept: /parfois|de temps en temps|occasion|ponctuel|au besoin|selon les besoins|sometimes|occasional|at times|from time to time|(as|when) needed|أحيان|عند الحاجة|من حين|عرضي|بين الحين/i,
  },
  {
    word: "only helping",
    // Helping a colleague is a smaller role. Helping customers is the job itself.
    said: /(j['’]\s?|^\s*)aid(e|er|é)\b(?! (les? |la |des? |aux? )?(client|visiteur|patient|élève))|\bassist(e|er|é|ance)\b|particip|^\s*(i )?(help|assist)(ed)?\b(?! (the |our )?(them|customer|client|guest|people|visitor|patient|student))|\bhelp(ed)? (with|out)|أساعد (?!ال?(زب|عمل|مرض|تلا))|المساعدة|أشارك/i,
    kept: /\baid(e|er|é|ant)\b|assist|particip|contribu|appui|soutien|accompagn|orient|conseil|support|help|guid|advis|contribut|المساعد|مساعد|المساهم|مساهم|المشارك|مشارك|دعم/i,
  },
  {
    word: "only basic",
    said: /notions|débutant|bases? d|\bbasics?\b|beginner|مبتدئ|أساسيات/i,
    kept: /notion|débutant|bases?\b|basic|beginner|elementary|fundamental|introduct|مبتدئ|أساسي|مبادئ/i,
  },
];

/** How little a line claims, such as "only sometimes", or nothing when it is an ordinary task. */
export const modestyOf = (line: string) =>
  MODEST.filter(({ said }) => said.test(line)).map(({ word }) => word);

/** Small words that make a claim bigger. The AI likes to borrow them from the job post. */
const BIGGER: { word: string; said: RegExp }[] = [
  { word: "monthly", said: /mensuel|chaque mois|par mois|tous les mois|monthly|(every|each|per|a) month|شهري|كل شهر|في الشهر/i },
  { word: "weekly", said: /hebdomadaire|(chaque|par) semaine|weekly|(every|each|per|a) week|أسبوعي|كل أسبوع|في الأسبوع/i },
  { word: "daily", said: /quotidien|(chaque|par) jour|daily|(every|each|per|a) day|يومي|كل يوم|في اليوم/i },
  { word: "yearly", said: /annuel|(chaque|par) an|annual|yearly|(every|each|per|a) year|سنوي|كل سنة/i },
  { word: "quality", said: /qualit[ée]|quality|جودة/i },
  { word: "checking", said: /contr[ôo]l|v[ée]rif|\bcheck(?![- ]?(in|out))|\baudit|inspect|make sure|مراقب|تحقق|تأكد|تدقيق/i },
  { word: "leading people", said: /encadr|supervis|manage(ment|r)? d.(une |[ée])|\bled\b|\blead(ing)?\b|manag(e|ed|ing) (a |the )?(team|staff)|إشراف|يشرف|قيادة/i },
  {
    word: "running the business",
    said: /\b(operat|run|ran|manag|direct|own)\w* (a|an|the) ([\w-]+ ){0,2}(riad|hotel|restaurant|shop|store|caf[eé]|boutique|business|company|warehouse)\b(?!['’]s)|(gestion|gérance|exploitation|direction) (du |de la |de l['’]|d['’]une? )([\p{L}-]+ )?(riad|hôtel|restaurant|magasin|café|boutique|entreprise|entrepôt)(?!\p{L})|(إدارة|تسيير) (ال)?(رياض|فندق|مطعم|متجر|محل|مقهى|شركة|مخزن)(?!\p{L})/iu,
  },
];

const IN_CHARGE = /responsable d|en charge d|\bin charge of|responsible for|مسؤول(ة)? عن/i;

/** Words from the job post without the parts that claim more than this line of the CV shows. */
export function honestPart(jobWords: string, line: string): string {
  const cut = BIGGER.filter(({ said }) => said.test(jobWords) && !said.test(line)).reduce(
    (text, { said }) => text.replace(new RegExp(`\\s*(و|et |and |de |of )?\\S*(${said.source})\\S*`, "giu"), ""),
    jobWords
  );
  return cut.trim();
}

export const YEARS_OF_EXPERIENCE =
  /(\d+|\bune?|deux|trois|quatre|cinq|six|one|two|three|four|five|سنتين|ثلاث|أربع|خمس)\+?\s*(ans|an|années?|years?|سنوات|سنة|أعوام)(?!\p{L})/iu;

export const PRAISE =
  /ma[iî]tris(e|ant)|\bexpert|confirmée?\b|solides?\b|approfondi|excellent|aguerri|exp[ée]riment[ée]|proficien|experienced|seasoned|\bstrong\b|\bsolid\b|extensive|proven|skilled|إتقان|متقن|خبير|sp[ée]cialisée? dans|speciali[sz]ing in|luxury|prestigi|de luxe|haut de gamme|فاخر|خبرة (واسعة|قوية|كبيرة|طويلة)/iu;

/** Says that somebody works or worked in a trade. Looking for a first experience is not that. */
const HAS_WORKED =
  /\ben poste\b|(?<!premi[èe]re )expérience(?! (requise|exigée))|\b(une?|la|bonne) pratique d|actuellement (?!à la recherche|en (recherche|formation|études)|étudiant)|exer[çc]ant|assurant|charg[ée]e? de|\b(currently|now) (work|employ|a |an )|\bwork(s|ed|ing) (as|in|at|for)\b|(?<!first (work |job |professional )?)\bexperience\b|hands-on|practice in|يعمل|تعمل|يشتغل|تشتغل|(?<!أول )خبرة|ممارسة/iu;

const FIRST_PERSON = /(^|[\s,(])(je\s|j['’]|mon\s|mes\s|I\s|my\s)|^(أقوم|أستقبل|أرتب|أحضر|أسجل|أساعد|أعمل|أتأكد|قمت)/iu;

/** "Répondre aux messages" among lines like "Accueil des clients". */
export const FRENCH_INFINITIVE =
  /(?:^|^\p{L}+ et )\p{L}*(er|ir|ettre|endre|ondre|crire|duire|ivre) (les?|la|l['’]|des|du|aux?|à|une?|en|et|sur) ?/iu;
const LABEL = /^[^:]{2,45}[^\d\s:]\s?:\s/;

/** Names in the job post that can't be a figure of speech, such as SAP, CNSS or CapCut. */
export function namedTerms(job: string): string[] {
  const words = job.match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words)].filter(
    (w) => (w.match(/\p{Lu}/gu) ?? []).length > 1 || (/\p{L}/u.test(w) && /\d/.test(w))
  );
}

export interface ClaimContext {
  /** Everything the user wrote on their CV. */
  source: string;
  /** What the job post asks for and the CV doesn't show. */
  gaps: string[];
  /** Named tools and labels in the job post. */
  named: string[];
  /** The user's skills. A tool named in a line has to stay in it. */
  skills: string[];
  /** See foreignWords. Empty when the AI has not seen the job post. */
  foreign?: Set<string>;
  /** The CV lists no job, so nothing may suggest there was one. */
  noJob?: boolean;
  /** The job they apply for. Looking for a post as a manager does not say they are one. */
  title?: string;
}

/** The start of each longer word, enough to recognise it in another form. */
export const stems = (text: string) =>
  plain(text)
    .split(" ")
    .filter((w) => w.length > 3 || /\d/.test(w))
    .map((w) => w.replace(/^ال/, "").slice(0, 5));

/** Words of the job post that say nothing about this person, going by the CV and what matched it. */
export function foreignWords(job: string, ...known: string[]): Set<string> {
  const own = new Set(known.flatMap(stems));
  return new Set(stems(job).filter((w) => w.length > 4 && !own.has(w)));
}

/** For somebody who makes software these say no more than "work". On a building site they do. */
const SOFTWARE = /(?<!\p{L})(web|websites?|software|apps?|apis?|frontend|backend|full[- ]?stack|logiciels?|site (web|internet)|d[ée]velopp\p{L}*|برمج\p{L}*)(?!\p{L})/iu;
const MAKING = /^(build|builds|building|built|features?|fonctionnalites?)$/;
/** "Technicien spécialisé" is a diploma, without that word on the CV. */
const DIPLOMA = /^(diploma|diplome|دبلوم|شهادة)$/;
const HAS_STUDIED = /^EDUCATION$/m;
const saysNothing = (word: string, source: string) =>
  (MAKING.test(word) && SOFTWARE.test(source)) || (DIPLOMA.test(word) && HAS_STUDIED.test(source));

/** "Holds a in computer networks": a word was taken out, and the sentence no longer holds. */
const HOLE = new RegExp(
  [
    String.raw`(?<![\p{L}-])(a|an|the) (in|of|and|or|with|for|to|is|at|on)\b(?!-)`,
    String.raw`(?<![\p{L}-])(un|une|le|la|les|des) (en|et|ou|de|dans|avec|pour|est|sur)(?![\p{L}-])`,
    String.raw`(?<![\p{L}-])(and|or|of|with|a|an|the|et|ou|de|du|avec|un|une|le|la)\s*([.,;:]|$)`,
    String.raw`(?<![\p{L}-])(with|in|of|and|avec|dans|et) (and|or|with|of|et|ou|avec)\b`,
  ].join("|"),
  "iu"
);
export const hasHole = (text: string) => HOLE.test(text);

const JOINS = /^(in|on|of|and|or|with|for|to|at|by|from|as|the|a|an)$/i;

/**
 * "Install operating on computers": the AI only cut "systems" out. In English the last word of a group
 * carries it, so without that one the rest means nothing. "In a [support] tool" is fine.
 */
export function isCutShort(written: string, corrected: string, words: string[]): boolean {
  const split = (text: string) => text.match(/[\p{L}\p{N}'’-]+|[.,;:!?]/gu) ?? [];
  const isEnd = (word?: string) => !word || JOINS.test(word) || /^[.,;:!?]$/.test(word);
  const [before, after] = [split(written), split(corrected)];
  return before.some((word, i) => {
    const [left, right] = [before[i - 1], before[i + 1]];
    if (!words.includes(plain(word)) || isEnd(left) || !isEnd(right)) return false;
    return after.some((w, j) => w === left && after[j + 1] === right);
  });
}

/** "Document solutions", when only the job post speaks of documenting and solutions. */
const borrowedWords = (written: string, foreign: Set<string>, source: string) =>
  plain(written)
    .split(" ")
    .filter((w) => !saysNothing(w, source) && stems(w).some((s) => foreign.has(s)));

/** Too small or too general to be something the person did. */
const NO_CLAIM = /^(avec|dans|pour|chez|votre|notre|leurs?|cette|gestion|with|from|your|will|that|this|have|handl(e|ed|ing)|manag(e|ed|ing|ement)|issues?|problems?|problemes?|إدارة|تدبير)$/;

/**
 * Words of the job post that are nowhere on the CV. Some only name the same thing better, and some are
 * things this person never did. That takes an understanding of the words, so the AI has to say which.
 * Without `post`, every word that is not on the CV: a job post in another language has none of them.
 */
export function wordsFromPost(written: string, post: string | null, source: string): string[] {
  const theirs = post === null ? null : new Set(stems(post));
  const own = new Set(stems(source));
  return [...new Set(plain(written).split(" "))].filter(
    (w) => !NO_CLAIM.test(w) && !saysNothing(w, source) && stems(w).some((s) => s.length > 3 && (!theirs || theirs.has(s)) && !own.has(s))
  );
}

/** How a line is written, apart from what it claims. */
export function styleProblems(written: string, original: string): string[] {
  const problems: string[] = [];
  if (FIRST_PERSON.test(written)) problems.push("It is written in the first person.");
  if (FRENCH_INFINITIVE.test(written)) problems.push("It starts with an infinitive. Start with a noun.");
  if (LABEL.test(written) && !LABEL.test(original)) {
    problems.push("It starts with a label and a colon. Write one plain phrase.");
  }
  return problems;
}

const EVERYDAY = /^(do|does|did|make|makes|made|get|got)(?= )|\ba lot\b|(?<=^\w+ )some\b|\b(plein|beaucoup|pas mal) de\b/i;

/** "Make some APIs": true, but it reads like the person talking and not like a CV. */
export function plainWords(written: string): string[] {
  const found = written.match(EVERYDAY)?.[0];
  return found ? [`It still uses an everyday word ("${found}"). Use the exact word of the trade for the same task, and say nothing more.`] : [];
}

/** What a rewritten text says that its original doesn't. The wording is for the AI, not the user. */
export function problemsWith(
  text: string,
  original: string,
  { source, gaps, named, skills, foreign = new Set(), title = "", noJob }: ClaimContext,
  kind: "line" | "summary" | "skill" = "line"
): string[] {
  const at = kind === "summary" && title ? text.toLowerCase().lastIndexOf(title.toLowerCase()) : -1;
  const written = at === -1 ? text : text.slice(0, at) + text.slice(at + title.length);
  // The summary may use any fact on the CV. A line may only use its own.
  const own = kind === "line" ? original : source;
  const problems: string[] = [];

  const known = new Set(numbersIn(own));
  const now = new Set(numbersIn(written));
  const added = [...now].filter((n) => !known.has(n));
  if (added.length) problems.push(`It adds a number that is not in the original: ${added.join(", ")}.`);
  if (kind === "line") {
    const lost = [...known].filter((n) => !now.has(n));
    if (lost.length) problems.push(`It must keep this figure, in digits: ${lost.join(", ")}.`);
    for (const { word, said } of BIGGER) {
      if (said.test(written) && !said.test(original)) {
        problems.push(`It says "${word}" in some form, and the original does not.`);
      }
    }
    // Only names, because other words change with grammar and language.
    for (const tool of skills.filter((s) => /^\p{Lu}[\p{L}\p{N}. ]*$/u.test(s))) {
      if (mentions(original, tool) && !mentions(written, tool)) problems.push(`It must keep "${tool}".`);
    }
    for (const { said, kept, word } of MODEST) {
      if (said.test(original) && !kept.test(written)) {
        problems.push(`The original says ${word}, and that is lost.`);
      }
    }
    const [sometimes] = MODEST;
    if (sometimes.kept.test(written) && !sometimes.said.test(original) && !sometimes.kept.test(original)) {
      problems.push("It says this happened only sometimes, and the original does not.");
    }
  }
  // One such word can be an ordinary synonym. Two are a task from the job post.
  const borrowed = kind === "summary" ? [] : borrowedWords(written, foreign, source);
  if (borrowed.length > 1) {
    problems.push(`It takes this from the job post and not from the CV: "${borrowed.join('", "')}".`);
  }
  if (IN_CHARGE.test(written) && !IN_CHARGE.test(own)) {
    problems.push("It says the candidate is in charge, and the original does not.");
  }
  if (YEARS_OF_EXPERIENCE.test(written) && !YEARS_OF_EXPERIENCE.test(source)) {
    problems.push("It states a number of years that the CV does not state.");
  }
  if (kind === "summary" && noJob && HAS_WORKED.test(written) && !HAS_WORKED.test(own)) {
    problems.push(`It suggests that the candidate has worked in this trade ("${written.match(HAS_WORKED)![0]}"), and the CV lists no job.`);
  }
  if (PRAISE.test(written) && !PRAISE.test(own)) {
    problems.push(`It rates the candidate ("${written.match(PRAISE)![0]}"), and the original does not.`);
  }
  for (const term of new Set([...gaps, ...named])) {
    if (mentions(written, term) && !mentions(source, term)) {
      problems.push(`It mentions "${term}", which the CV does not show.`);
    }
  }
  return problems;
}

/**
 * Tasks the person only helps with or does now and then, which the summary presents like any other.
 * A task is recognised by the words that nothing else on the CV has.
 */
export function overstatedTasks(summary: string, doc: ResumeDocument): string[] {
  // "Aide comptable" and "Bennani Conseil" are names, and say nothing about how small a task is.
  const names = [doc.basics.headline, ...doc.experience.flatMap((e) => [e.role, e.company])];
  const said = names.filter((name) => hasText(plain(name))).reduce(
    (text, name) => text.replace(new RegExp(name.replace(/[^\p{L}\p{N}]+/gu, ".+?"), "giu"), ""),
    summary
  );
  const written = new Set(stems(said));
  const everything = visibleText({ ...doc, summary: "" });
  return doc.experience.flatMap((e) => e.bullets).filter((line) => {
    const modest = MODEST.filter((m) => m.said.test(line));
    if (!modest.length || modest.some((m) => m.kept.test(said))) return false;
    const others = new Set(stems(everything.replace(line, "")));
    return stems(line).some(
      (w) => written.has(w) && !others.has(w) && !modest.some((m) => m.said.test(w))
    );
  });
}

/** Everything a reader sees on the CV, in one string. */
export function visibleText(doc: ResumeDocument): string {
  return [
    doc.basics.headline,
    doc.summary,
    ...doc.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...doc.projects.flatMap((p) => [p.name, p.meta, p.description]),
    ...doc.education.flatMap((e) => [e.degree, e.school, e.details]),
    ...doc.skills.flatMap((s) => [s.group, ...s.items]),
    ...doc.certifications,
    ...doc.languages,
  ].join("\n");
}

/** What the user should still check: flagged, and still on the CV as the AI wrote it. */
export function openChecks(doc: ResumeDocument): ResumeDocument["aiChanges"] {
  const text = visibleText(doc);
  return doc.aiChanges.filter((c) => c.ungroundedClaim && c.revised && text.includes(c.revised));
}

/**
 * Keeps only the words that really are in the job post and really are missing from the CV. The AI
 * proposes them, because picking out what matters takes an understanding of all three languages.
 */
export function confirmMissingWords(proposed: string[], cv: string, job: string): string[] {
  const usable = proposed
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && w.length <= 50 && mentions(job, w) && !mentions(cv, w));
  // "SAP" and "SAP system" are one thing to the reader.
  return usable.filter(
    (w, i) => !usable.some((x, j) => i !== j && mentions(w, x) && (plain(w) !== plain(x) || j < i))
  );
}

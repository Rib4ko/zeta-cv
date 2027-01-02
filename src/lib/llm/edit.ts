import { z } from "zod";
import { PRAISE, problemsWith, styleProblems, visibleText, type ClaimContext } from "../claim-check";
import { readContact } from "../contact-words";
import { cvWithNames, JOB_FIELDS, jobsToChoose, PROJECT_FIELDS, spotsOf, STUDY_FIELDS, textAt, type CvEdit, type Spot, type SpotField } from "../cv-edits";
import { hasText } from "../edit-resume";
import { inLanguage } from "../language";
import { LanguageSchema, type ResumeDocument, type ResumeLanguage } from "../schema";
import { cleanPlainText, plain } from "../utils";
import { asLine, isDarija, isIn, periodFrom, placeFrom, properName, QUALITY, saysNoMore, spoken } from "./own-words";
import { editRequest } from "./prompts";
import { askLlm, type AiError } from "./provider";
import type { Asker } from "./types";

/** What kind of message it is. Only "change" touches the CV. */
export const EDIT_KINDS = ["change", "better", "rewrite", "shorter", "translate", "look", "photo", "contact", "unclear", "other"] as const;
export type EditKind = (typeof EDIT_KINDS)[number];

export interface EditArgs {
  message: string;
  /** The last messages, and what was done for them. */
  before: { said: string; did: string }[];
  doc: ResumeDocument;
}

export interface EditAnswer {
  kind: EditKind;
  /** The language they want the whole CV in. */
  to?: ResumeLanguage;
  edits: CvEdit[];
  /** The AI wanted to write something that the person did not say. */
  refused: boolean;
}

const DOES = ["add_job", "add_line", "add_study", "add_skill", "add_language", "add_certificate", "change", "remove"] as const;
const ChangeSchema = z.object({
  do: z.enum(DOES),
  at: z.string().catch(""),
  field: z.string().catch(""),
  text: z.string().catch(""),
  place: z.string().catch(""),
  town: z.string().catch(""),
  period: z.string().catch(""),
  said: z.string().catch(""),
});
type Change = z.infer<typeof ChangeSchema>;
const EditSchema = z.object({
  kind: z.enum(EDIT_KINDS),
  to: LanguageSchema.optional().catch(undefined),
  changes: z.array(z.unknown()).catch([]),
});

/** More than this in one message is not what somebody typed on a phone. */
const MOST = 12;

/** They say how well they speak it. Otherwise no level goes on the CV. */
const LEVEL =
  /m[ie]?z[iy]a?n|mezian|chwi?ya|chouiya|mte9|mo?tqen|bien|\bbon\b|courant|couramment|notion|débutant|moyen|interm[ée]diaire|parfait|maternelle|natif|native|fluent|\bgood\b|\bwell\b|basic|beginner|advanced|avanc[ée]|\b[abc][12]\b|un peu|a little|مزيان|شوية|متقن|بطلاقة|جيد|مبتدئ|متوسط|الأم/iu;

/** "Encaissement" is not "Gestion des opérations d'encaissement". */
const HIGHER = /\bgestion|\bg[ée]r(?:er|é|ait|ais)|responsab|supervis|pilotage|coordin|encadre|\bdirection\b|\bmanag|\bled\b|in charge|oversee|\boversaw|إدارة|تسيير|مسؤول|إشراف|تدبير/iu;
const IN_CHARGE = /g[ée]r|gest|responsab|supervis|pilot|coordin|encadr|dirig|direct|manag|charge|\bled\b|\blead|overs|msoul|mas2oul|mes2oul|mss?[ei]?yy?er|kansayer|kanseyer|إدارة|أدير|كندير|كنسير|سير|مسؤول|مسئول|إشراف|أشرف|تدبير/iu;
/** A kind of school, and how people say it. */
const SCHOOLS: [RegExp, RegExp][] = [
  [/universit|facult|جامعة|كلية/iu, /universit|facult|\bfac\b|jami3|koul+iy|جامع|كلية/iu],
  [/lyc[ée]e|high school|secondary|ثانوية/iu, /lyc[ée]e|high school|secondary|tanawi|ثانوي|ليسي/iu],
  [/institut|معهد/iu, /institut|ista|ofppt|ma3had|معهد/iu],
  [/[ée]cole|school|مدرسة/iu, /[ée]cole|school|madrasa|lmdrasa|مدرسة|ليكول/iu],
];

const fieldsAt = (spot: Spot): readonly string[] =>
  spot.section === "experience" && spot.bullet === undefined
    ? JOB_FIELDS
    : spot.section === "education"
      ? STUDY_FIELDS
      : spot.section === "projects"
        ? PROJECT_FIELDS
        : [];

/**
 * Reads what somebody wants changed on their CV, in one request. The AI never sends the CV back. It sends
 * a short list of changes, each with the words that ask for it, and only what stands in those words passes.
 */
export async function readEdit(args: EditArgs, askers?: Asker[]): Promise<EditAnswer | { error: AiError }> {
  const { doc } = args;
  const { language } = doc;
  // The app has taken these out already. This is for whoever asks without it.
  const message = readContact(args.message).rest;
  const before = args.before.map(({ said, did }) => ({ said: readContact(said).rest, did }));
  const spots = spotsOf(doc);
  const answer = await askLlm(
    editRequest({ message, before, cv: cvWithNames(doc), language }),
    (json) => {
      const { kind, to, changes } = EditSchema.parse(json);
      const usable = changes.flatMap((c): Change[] => {
        const parsed = ChangeSchema.safeParse(c);
        return parsed.success ? [parsed.data] : [];
      });
      if (changes.length && !usable.length) throw new Error("The answer has no change that can be read.");
      const written = usable.filter((c) => c.do !== "remove").map((c) => c.text);
      if (!written.filter(hasText).every((x) => inLanguage(x, language))) throw new Error("The answer is in the wrong language.");
      return { kind, to, changes: usable.slice(0, MOST) };
    },
    askers
  );
  if (!answer.value) return { error: answer.error };
  const { kind, to, changes } = answer.value;
  if (kind !== "change" && !changes.length) return { kind, edits: [], refused: false, ...(kind === "translate" && to ? { to } : {}) };

  const wasSaid = isIn(message);
  /** A place or a time may come from the message before, when this one goes on with it. */
  const told = [message, ...before.map((b) => b.said)].join("\n");
  const source = `${visibleText(doc)}\n${spoken(told)}`;
  const context: ClaimContext = { source, gaps: [], named: [], skills: [] };
  /** Praise only stands on the CV when they wrote exactly that. "Make me look experienced" is a wish. */
  const isPraise = (text: string, old = "") =>
    [PRAISE, QUALITY].some((praise) => praise.test(text) && !praise.test(old)) && !plain(message).includes(plain(text));
  const isHigher = (text: string, from: string) => HIGHER.test(text) && !IN_CHARGE.test(from);
  const isNew = (text: string) => hasText(text) && !isPraise(text) && !isHigher(text, told) && saysNoMore(text, told, { ...context, source: spoken(told) }, language);
  const place = (text: string) => (isDarija(text) ? "" : placeFrom(text, told));
  /** "Licence f Rabat" names a town, not the University of Rabat. */
  const school = (text: string) => (SCHOOLS.some(([kind, said]) => kind.test(text) && !said.test(told)) ? "" : place(text));

  let refused = false;
  const refuse = (): CvEdit[] => {
    refused = true;
    return [];
  };
  const jobs = jobsToChoose(doc);
  const newJobs = changes.filter((c) => c.do === "add_job");

  /** The new words for something that stands there already. Null when they say more than was asked. */
  const reworded = (spot: Spot, field: SpotField | undefined, change: Change): string | null => {
    const old = textAt(doc, spot, field);
    const text = cleanPlainText(change.text);
    if (!hasText(text)) return field && !["role", "degree", "name"].includes(field) ? "" : null;
    const from = `${old}\n${told}`;
    if (field === "period") return periodFrom(text, from, language) || null;
    if (field === "school") return school(text) || null;
    if (field === "company" || field === "location" || spot.section === "city") {
      return isDarija(text) ? null : placeFrom(text, from) || null;
    }
    if (isPraise(text, old) || (spot.section !== "summary" && isHigher(text, from))) return null;
    if (spot.section === "summary") {
      const title = doc.basics.headline;
      const bad = [...styleProblems(text, old), ...problemsWith(text, source, { ...context, title, noJob: !jobs.length && !newJobs.length }, "summary")];
      return bad.length ? null : text;
    }
    if (spot.section === "languages") return levelSaid(text, `${old} ${told}`);
    // Something they wrote themselves stands as they want it. New words for an old line may not say more or less.
    const isTheirs = plain(message).includes(plain(text));
    const loses = problemsWith(text, `${old}\n${spoken(told)}`, context).filter((p) => /that is lost/.test(p));
    return isTheirs || (!loses.length && saysNoMore(text, from, context, language)) ? asLine(text) : null;
  };

  const edits = changes.flatMap((change): CvEdit[] => {
    if (!wasSaid(change.said)) return refuse();
    const text = asLine(change.text);
    switch (change.do) {
      case "remove": {
        const found = spots.find((s) => s.id === change.at.trim().toUpperCase());
        return found && hasText(textAt(doc, found.spot)) ? [{ do: "remove", spot: found.spot }] : refuse();
      }
      case "change": {
        const found = spots.find((s) => s.id === change.at.trim().toUpperCase());
        if (!found) return refuse();
        const fields = fieldsAt(found.spot);
        const field = fields.find((f) => f === change.field) as SpotField | undefined;
        if (fields.length && !field) return refuse();
        const next = reworded(found.spot, field, change);
        if (next === null) return refuse();
        return next === textAt(doc, found.spot, field) ? [] : [{ do: "set", spot: found.spot, field, text: next }];
      }
      case "add_job": {
        if (!isNew(text)) return refuse();
        // Its lines come with it, so the two can never be parted.
        const mine = newJobs.length === 1 ? changes.filter((c) => c.do === "add_line" && c.at.trim().toUpperCase() === "NEW") : [];
        const bullets = mine.filter((c) => wasSaid(c.said) && isNew(c.text)).map((c) => asLine(c.text));
        if (bullets.length < mine.length) refused = true;
        return [
          { do: "job", job: { role: text, company: place(change.place), location: place(change.town), period: periodFrom(change.period, told, language), bullets } },
        ];
      }
      case "add_line": {
        const at = change.at.trim().toUpperCase();
        if (at === "NEW" && newJobs.length === 1) return [];
        if (!isNew(text)) return refuse();
        const index = Number(at.match(/^J(\d+)/)?.[1] ?? 0) - 1;
        const job = doc.experience[index]?.id ?? (jobs.length === 1 ? jobs[0].id : null);
        return [{ do: "line", job, text }];
      }
      case "add_study": {
        if (!isNew(text)) return refuse();
        const period = /(19|20)\d\d/.test(change.period) ? periodFrom(change.period, told, language) : "";
        return [{ do: "study", study: { degree: text, school: school(change.place), location: place(change.town), period, details: "" } }];
      }
      case "add_language": {
        const named = levelSaid(text, told);
        return named && named.length <= 40 ? [{ do: "language", text: named }] : refuse();
      }
      default:
        if (!isNew(text) || text.length > 60) return refuse();
        return [{ do: change.do === "add_skill" ? "skill" : "certificate", text: properName(text) }];
    }
  });
  return { kind: "change", edits, refused };
}

/** "Anglais (courant)" is only "Anglais" when they did not say how well they speak it. */
const levelSaid = (text: string, from: string) =>
  asLine(LEVEL.test(from) ? cleanPlainText(text) : cleanPlainText(text).replace(/\s*[(:–—-].*$/u, ""));


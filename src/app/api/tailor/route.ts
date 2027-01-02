import { getCache } from "@vercel/functions";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MAX_EARLIER, MAX_STORY, type Told } from "@/lib/answers";
import { applyEdits, MAX_MESSAGE } from "@/lib/cv-edits";
import {
  cookieFor,
  COUNT_COOKIE,
  CVS_A_DAY,
  DAY_IN_SECONDS,
  finishedToday,
  mayAsk,
  mayTell,
  MESSAGE_COOKIE,
  MESSAGES_A_DAY,
} from "@/lib/daily-limit";
import { isBlankResume } from "@/lib/edit-resume";
import { IMPORT_FILE_TYPES, MAX_IMPORT_PICTURES, MAX_IMPORT_TEXT, MIN_IMPORT_TEXT } from "@/lib/import-limits";
import { readEdit, type EditAnswer } from "@/lib/llm/edit";
import { askGemini } from "@/lib/llm/gemini";
import { askGroq } from "@/lib/llm/groq";
import { improveCv, shortenCv } from "@/lib/llm/improve";
import { wordExperience, type WordedExperience } from "@/lib/llm/experience";
import { readStory } from "@/lib/llm/story";
import { normalizeLlmResume } from "@/lib/llm/normalize";
import { importRequest } from "@/lib/llm/prompts";
import { askLlm, type AiError } from "@/lib/llm/provider";
import {
  ChangeLevelSchema,
  LanguageSchema,
  ResumeDocumentSchema,
  type HiddenPart,
  type JobOffer,
  type ResumeDocument,
  type ResumeLanguage,
} from "@/lib/schema";

export const runtime = "nodejs";
/** Several AI requests in a row, each with its own time limit. */
export const maxDuration = 180;

const RequestSchema = z.discriminatedUnion("task", [
  /** Copies an uploaded CV into the form as it is, from the file itself or from its text. */
  z.object({
    task: z.literal("import"),
    sourceText: z.string().trim().max(MAX_IMPORT_TEXT).default(""),
    language: LanguageSchema,
    files: z
      .array(z.object({ mimeType: z.enum(IMPORT_FILE_TYPES), data: z.string().regex(/^[A-Za-z0-9+/]+=*$/) }))
      .max(MAX_IMPORT_PICTURES)
      .default([]),
  }),
  /** Rewrites the CV in the form. */
  z.object({
    task: z.literal("improve"),
    doc: ResumeDocumentSchema.refine((doc) => !isBlankResume(doc)),
    jobDescription: z.string().max(30_000).default(""),
    language: LanguageSchema,
    level: ChangeLevelSchema,
    /** Only shortens and joins lines. The job post, language and level then play no part. */
    shorter: z.boolean().default(false),
  }),
  /** Words an experience the user describes, for them to check and add. */
  z.object({
    task: z.literal("experience"),
    text: z.string().trim().min(3).max(3_000),
    doc: ResumeDocumentSchema,
    jobDescription: z.string().max(30_000).default(""),
    wanted: z.array(z.string().max(100)).max(20).default([]),
    /** The trade of the job post, one of `SECTORS`. */
    trade: z.string().max(60).default(""),
    language: LanguageSchema,
  }),
  /** Makes a first CV from what somebody tells about themselves. Never their name or contact details. */
  z.object({
    task: z.literal("story"),
    wanted: z.string().trim().min(1).max(100),
    typed: z.boolean(),
    gender: z.enum(["masculine", "feminine", ""]),
    worked: z.boolean(),
    story: z.string().trim().max(MAX_STORY),
    ticked: z.array(z.string().max(100)).max(20).default([]),
    tickedJob: z.string().trim().max(100).default(""),
    earlier: z
      .array(
        z.object({
          job: z.string().trim().max(100),
          ticked: z.array(z.string().max(100)).max(20),
          story: z.string().trim().max(MAX_STORY),
        })
      )
      .max(MAX_EARLIER)
      .default([]),
    level: z.string().max(60),
    studies: z.string().trim().max(300),
    language: LanguageSchema,
  }),
  /** What somebody wants changed on their CV. It comes without their name, contact details or photo. */
  z.object({
    task: z.literal("edit"),
    message: z.string().trim().min(1).max(MAX_MESSAGE),
    before: z.array(z.object({ said: z.string().max(MAX_MESSAGE), did: z.string().max(1_500) })).max(2).default([]),
    doc: ResumeDocumentSchema,
  }),
]);

/** The app turns these into a message in the user's language. */
export type TailorError = "invalid" | "limit" | AiError;

export type TailorResponse =
  | { document: ResumeDocument; missing: string[]; hidden?: HiddenPart[]; offer?: JobOffer }
  | { experience: WordedExperience }
  | { told: Told }
  | { edit: EditAnswer }
  | { error: TailorError };

const MAX_BODY = 200_000;
/** Vercel refuses more than 4.5 MB. */
const MAX_BODY_WITH_FILES = 4_400_000;

const answer = (body: TailorResponse, status = 200) => NextResponse.json(body, { status });
const fail = (error: TailorError) =>
  answer({ error }, { invalid: 400, busy: 429, usedUp: 429, limit: 429, failed: 502 }[error]);

export async function POST(req: NextRequest) {
  const body = await req.text().catch(() => "");
  if (body.length > MAX_BODY_WITH_FILES) return fail("invalid");
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return fail("invalid");
  }
  const parsed = RequestSchema.safeParse(json);
  if (!parsed.success) return fail("invalid");
  const args = parsed.data;
  if (body.length > MAX_BODY && !(args.task === "import" && args.files.length)) return fail("invalid");

  const now = new Date();
  const finished = finishedToday(req.cookies.get(COUNT_COOKIE)?.value, now);
  if ((args.task === "improve" || args.task === "story") && finished >= CVS_A_DAY) return fail("limit");
  const messages = finishedToday(req.cookies.get(MESSAGE_COOKIE)?.value, now);
  if (args.task === "edit" && messages >= MESSAGES_A_DAY) return fail("limit");
  const address = req.headers.get("x-real-ip") ?? "";
  if (!(await mayAsk(getCache(), address, process.env.GEMINI_API_KEY ?? "", now))) return fail("usedUp");
  const counted = (body: TailorResponse, cookie: string, count: number) => {
    const res = answer(body);
    res.cookies.set(cookie, cookieFor(count, now), {
      httpOnly: true,
      sameSite: "lax",
      secure: Boolean(process.env.VERCEL),
      maxAge: DAY_IN_SECONDS,
      path: "/api/tailor",
    });
    return res;
  };
  /** The AI finished a CV, so that is one more for today. */
  const finish = (body: TailorResponse) => counted(body, COUNT_COOKIE, finished + 1);

  if (args.task === "improve") {
    const result = args.shorter ? await shortenCv(args) : await improveCv(args);
    return "error" in result ? fail(result.error) : finish(result);
  }
  if (args.task === "experience") {
    const result = await wordExperience(args);
    return "error" in result ? fail(result.error) : answer({ experience: result });
  }
  if (args.task === "story") {
    const result = await readStory(args);
    return "error" in result ? fail(result.error) : finish({ told: result });
  }
  if (args.task === "edit") {
    if (!(await mayTell(getCache(), now))) return fail("usedUp");
    const result = await readEdit(args);
    if ("error" in result) return fail(result.error);
    // Only a message that does something counts. To a question back, people have to be able to answer.
    const does = applyEdits(args.doc, result.edits).done.length > 0 || result.edits.some((e) => e.do === "line");
    return does ? counted({ edit: result }, MESSAGE_COOKIE, messages + 1) : answer({ edit: result });
  }
  const { sourceText, files, language } = args;
  const hasText = sourceText.length >= MIN_IMPORT_TEXT;
  if (!files.length && !hasText) return fail("invalid");

  const read = (json: unknown, language?: ResumeLanguage) => {
    const document = normalizeLlmResume(json, language);
    if (isBlankResume(document)) throw new Error("The answer is an empty CV.");
    return document;
  };
  // Only Google reads files. When it can't, the text found in the file goes to the backup.
  const fromFile = files.length
    ? await askLlm(importRequest({ files }), (j) => read(j), [askGemini])
    : null;
  const result =
    fromFile && (fromFile.value || !hasText)
      ? fromFile
      : await askLlm(
          importRequest({ text: sourceText, language }),
          (j) => read(j, language),
          fromFile ? [askGroq] : undefined
        );
  if (result.value) return answer({ document: result.value, missing: [] });
  return fail(result.error);
}

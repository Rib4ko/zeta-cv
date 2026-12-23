import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isBlankResume } from "@/lib/edit-resume";
import { improveCv } from "@/lib/llm/improve";
import { normalizeLlmResume } from "@/lib/llm/normalize";
import { importRequest } from "@/lib/llm/prompts";
import { askLlm } from "@/lib/llm/provider";
import {
  ChangeLevelSchema,
  LanguageSchema,
  ResumeDocumentSchema,
  type ResumeDocument,
} from "@/lib/schema";

export const runtime = "nodejs";

const RequestSchema = z.discriminatedUnion("task", [
  /** Copies an uploaded CV into the form as it is. */
  z.object({
    task: z.literal("import"),
    sourceText: z.string().trim().min(10).max(60_000),
    language: LanguageSchema,
  }),
  /** Rewrites the CV in the form. */
  z.object({
    task: z.literal("improve"),
    doc: ResumeDocumentSchema.refine((doc) => !isBlankResume(doc)),
    jobDescription: z.string().max(30_000).default(""),
    language: LanguageSchema,
    level: ChangeLevelSchema,
  }),
]);

/** The app turns these into a message in the user's language. */
export type TailorError = "invalid" | "busy" | "failed";

export type TailorResponse =
  | { document: ResumeDocument; missing: string[] }
  | { error: TailorError };

const MAX_BODY = 200_000;

const answer = (body: TailorResponse, status = 200) => NextResponse.json(body, { status });
const fail = (error: TailorError) =>
  answer({ error }, { invalid: 400, busy: 429, failed: 502 }[error]);

export async function POST(req: NextRequest) {
  const body = await req.text().catch(() => "");
  if (body.length > MAX_BODY) return fail("invalid");
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return fail("invalid");
  }
  const parsed = RequestSchema.safeParse(json);
  if (!parsed.success) return fail("invalid");
  const args = parsed.data;

  if (args.task === "improve") {
    const result = await improveCv(args);
    return "error" in result ? fail(result.error) : answer(result);
  }
  const result = await askLlm(importRequest(args.sourceText, args.language), (j) => {
    const document = normalizeLlmResume(j, args.language);
    if (isBlankResume(document)) throw new Error("The answer is an empty CV.");
    return document;
  });
  if (result.value) return answer({ document: result.value, missing: [] });
  return fail(result.rateLimited ? "busy" : "failed");
}

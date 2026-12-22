import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { confirmMissingWords, runClaimCheck } from "@/lib/claim-check";
import { toChangeLevel } from "@/lib/change-level";
import { isBlankResume } from "@/lib/edit-resume";
import { callGeminiTailor } from "@/lib/llm/gemini";
import { callGroqTailor } from "@/lib/llm/groq";
import { LanguageSchema, type ResumeDocument } from "@/lib/schema";

export const runtime = "nodejs";

const RequestSchema = z.object({
  task: z.enum(["import", "improve"]),
  sourceText: z.string().trim().min(10).max(60_000),
  jobDescription: z.string().max(30_000).default(""),
  language: LanguageSchema,
  uiLanguage: LanguageSchema,
  level: z.number().min(0).max(10).default(2).transform(toChangeLevel),
});

/** The app turns these into a message in the user's language. */
export type TailorError = "invalid" | "busy" | "failed";

export type TailorResponse =
  | { document: ResumeDocument; missing: string[] }
  | { error: TailorError };

const fail = (error: TailorError, status: number) =>
  NextResponse.json<TailorResponse>({ error }, { status });

export async function POST(req: NextRequest) {
  const parsed = RequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid", 400);
  const args = parsed.data;

  let busy = false;
  for (const call of [callGeminiTailor, callGroqTailor]) {
    const result = await call(args);
    const { document } = result;
    if (result.ok && document && !isBlankResume(document)) {
      if (args.task === "import") {
        return NextResponse.json<TailorResponse>({
          document: { ...document, aiChanges: [], targetKeywordsMatched: [] },
          missing: [],
        });
      }
      const checked = runClaimCheck(document, args.sourceText);
      return NextResponse.json<TailorResponse>({
        document: checked,
        missing: confirmMissingWords(result.missingKeywords ?? [], checked, args.jobDescription),
      });
    }
    busy ||= Boolean(result.rateLimited);
    console.error(`[tailor] ${result.provider} failed: ${result.error ?? "empty CV"}`);
  }
  return busy ? fail("busy", 429) : fail("failed", 502);
}

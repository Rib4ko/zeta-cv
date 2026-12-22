import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { detectLanguage } from "@/lib/language";
import { computeAtsCoverage, runClaimCheck } from "@/lib/claim-check";
import { callGeminiTailor, type ProviderResult } from "@/lib/llm/gemini";
import { callGroqTailor } from "@/lib/llm/groq";

export const runtime = "nodejs";

const TailorRequestSchema = z.object({
  sourceText: z.string().min(10, "Please paste or upload your resume background first."),
  jobDescription: z.string().default(""),
  languageOverride: z.enum(["auto", "en", "fr", "ar"]).default("auto"),
  embellishmentLevel: z.number().int().min(0).max(10).default(2),
  mode: z.enum(["compare", "auto"]).default("compare"),
  photoDataUrl: z.string().optional(),
});

function enrich(res: ProviderResult, sourceText: string, jobDescription: string, level: number) {
  if (!res.ok || !res.document) return res;
  const checked = runClaimCheck(res.document, sourceText, level);
  const ats = computeAtsCoverage(checked, jobDescription);
  return {
    ...res,
    document: checked,
    ats,
    flaggedClaims: checked.aiChanges.filter((c) => c.ungroundedClaim).length,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = TailorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    const { sourceText, jobDescription, languageOverride, embellishmentLevel, mode, photoDataUrl } =
      parsed.data;

    const detectedLanguage = detectLanguage(jobDescription || sourceText);
    const targetLanguage = languageOverride === "auto" ? detectedLanguage : languageOverride;
    const args = { sourceText, jobDescription, language: targetLanguage, embellishmentLevel, photoDataUrl };

    if (mode === "compare") {
      const [geminiRaw, groqRaw] = await Promise.all([
        callGeminiTailor(args),
        callGroqTailor(args),
      ]);
      const candidates = [
        enrich(geminiRaw, sourceText, jobDescription, embellishmentLevel),
        enrich(groqRaw, sourceText, jobDescription, embellishmentLevel),
      ];
      const anyOk = candidates.some((c) => c.ok);
      if (!anyOk) {
        return NextResponse.json(
          {
            error: "Both Gemini and Groq failed to generate a resume.",
            candidates,
            detectedLanguage,
            targetLanguage,
          },
          { status: 502 }
        );
      }
      return NextResponse.json({
        detectedLanguage,
        targetLanguage,
        fallbackUsed: !geminiRaw.ok && groqRaw.ok,
        fallbackReason: !geminiRaw.ok && groqRaw.ok ? geminiRaw.error : undefined,
        candidates,
      });
    }

    // Auto mode: Gemini first, automatic Groq fallback on error / rate limit
    const geminiRaw = await callGeminiTailor(args);
    if (geminiRaw.ok) {
      return NextResponse.json({
        detectedLanguage,
        targetLanguage,
        fallbackUsed: false,
        candidates: [enrich(geminiRaw, sourceText, jobDescription, embellishmentLevel)],
      });
    }

    const groqRaw = await callGroqTailor(args);
    if (groqRaw.ok) {
      return NextResponse.json({
        detectedLanguage,
        targetLanguage,
        fallbackUsed: true,
        fallbackReason: geminiRaw.error,
        candidates: [enrich(groqRaw, sourceText, jobDescription, embellishmentLevel)],
      });
    }

    return NextResponse.json(
      {
        error: "Both Gemini and Groq failed.",
        candidates: [geminiRaw, groqRaw],
        detectedLanguage,
        targetLanguage,
      },
      { status: 502 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected server error." },
      { status: 500 }
    );
  }
}

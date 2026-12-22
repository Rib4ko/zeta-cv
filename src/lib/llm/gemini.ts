import type { ResumeDocument, ResumeLanguage } from "../schema";
import { normalizeLlmResume } from "./normalize";
import { buildTailorPrompt } from "./prompts";

export interface ProviderResult {
  provider: "gemini" | "groq";
  model: string;
  ok: boolean;
  document?: ResumeDocument;
  latencyMs: number;
  error?: string;
  rateLimited?: boolean;
}

export async function callGeminiTailor(args: {
  sourceText: string;
  jobDescription: string;
  language: ResumeLanguage;
  embellishmentLevel: number;
  photoDataUrl?: string;
}): Promise<ProviderResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const t0 = performance.now();

  if (!apiKey) {
    return { provider: "gemini", model, ok: false, latencyMs: 0, error: "GEMINI_API_KEY is not configured." };
  }

  const { system, user } = buildTailorPrompt(args);
  const isVertexExpress = apiKey.startsWith("AQ.");
  const endpoint = isVertexExpress
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: {
      temperature: Math.min(0.9, 0.15 + args.embellishmentLevel * 0.065),
      responseMimeType: "application/json",
    },
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });

    const latencyMs = Math.round(performance.now() - t0);
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        provider: "gemini",
        model,
        ok: false,
        latencyMs,
        rateLimited: res.status === 429,
        error: `Gemini ${res.status}: ${errText.slice(0, 220) || res.statusText}`,
      };
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!rawText) {
      return { provider: "gemini", model, ok: false, latencyMs, error: "Gemini returned an empty response." };
    }

    const doc = normalizeLlmResume(rawText, args.language, args.photoDataUrl);
    return { provider: "gemini", model, ok: true, document: doc, latencyMs };
  } catch (err) {
    return {
      provider: "gemini",
      model,
      ok: false,
      latencyMs: Math.round(performance.now() - t0),
      error: err instanceof Error ? err.message : "Gemini request failed.",
    };
  }
}

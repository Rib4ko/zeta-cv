import { LLM_RESUME_JSON_SCHEMA } from "../schema";
import { normalizeLlmResume } from "./normalize";
import { buildPrompt, type PromptArgs } from "./prompts";
import type { ProviderResult } from "./gemini";

const GROQ_FALLBACK_MODELS = [
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b",
  "qwen/qwen3-32b",
  "llama-3.1-8b-instant",
];

export async function callGroqTailor(args: PromptArgs): Promise<ProviderResult> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const preferredModel = process.env.GROQ_MODEL?.trim() || GROQ_FALLBACK_MODELS[0];
  const modelsToTry = Array.from(new Set([preferredModel, ...GROQ_FALLBACK_MODELS]));
  const t0 = performance.now();

  if (!apiKey) {
    return { provider: "groq", model: preferredModel, ok: false, latencyMs: 0, error: "GROQ_API_KEY is not configured." };
  }

  const { system, user } = buildPrompt(args);
  let lastError = "Groq request failed.";
  let lastModel = preferredModel;
  let rateLimited = false;

  for (const model of modelsToTry) {
    lastModel = model;
    // Try strict json_schema first; fall back to json_object if a model doesn't support strict mode
    for (const mode of ["json_schema", "json_object"] as const) {
      try {
        const response_format =
          mode === "json_schema"
            ? { type: "json_schema", json_schema: LLM_RESUME_JSON_SCHEMA }
            : { type: "json_object" };

        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: Math.min(0.9, 0.15 + args.level * 0.065),
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            response_format,
          }),
          signal: AbortSignal.timeout(45000),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          rateLimited ||= res.status === 429;
          lastError = `Groq (${model}) ${res.status}: ${errText.slice(0, 220)}`;
          // If schema mode unsupported, retry same model with json_object
          if (res.status === 400 && mode === "json_schema") continue;
          // If model unavailable or rate limited, try next model in fallback list
          if (res.status === 404 || res.status === 400 || res.status === 429) break;
          return {
            provider: "groq",
            model,
            ok: false,
            latencyMs: Math.round(performance.now() - t0),
            rateLimited,
            error: lastError,
          };
        }

        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const rawText = data.choices?.[0]?.message?.content ?? "";
        if (!rawText) {
          lastError = `Groq (${model}) returned empty content.`;
          continue;
        }

        const result = normalizeLlmResume(rawText, args.language);
        return {
          provider: "groq",
          model,
          ok: true,
          ...result,
          latencyMs: Math.round(performance.now() - t0),
        };
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Groq network/parse error.";
        if (mode === "json_schema") continue;
      }
    }
  }

  return {
    provider: "groq",
    model: lastModel,
    ok: false,
    latencyMs: Math.round(performance.now() - t0),
    rateLimited,
    error: lastError,
  };
}

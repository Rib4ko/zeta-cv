import { TEMPERATURE, type LlmReply, type LlmRequest } from "./types";

const TIMEOUT_MS = 30_000;
/** Groq retires models often, so an unknown one just moves on to the next. */
const MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];

export async function askGroq({ system, user, schema, files }: LlmRequest): Promise<LlmReply> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const models = [...new Set([process.env.GROQ_MODEL?.trim() || MODELS[0], ...MODELS])];
  if (files?.length) return { model: models[0], error: "Groq is only asked about text." };
  if (!apiKey) return { model: models[0], error: "GROQ_API_KEY is not configured." };

  let error = "";
  let rateLimited = false;
  let usedUp = true;
  for (const model of models) {
    // Not every model can follow a schema. The prompt describes the shape too.
    for (const response_format of [
      { type: "json_schema", json_schema: { ...schema, strict: true } },
      { type: "json_object" },
    ]) {
      try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model,
            temperature: TEMPERATURE,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            response_format,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
          const text = data.choices?.[0]?.message?.content;
          if (text) return { model, text };
          error = `${model} returned an empty answer.`;
          continue;
        }
        const detail = await res.text().catch(() => "");
        if (res.status === 429) {
          rateLimited = true;
          usedUp &&= /per day|\b[RT]PD\b/.test(detail);
        }
        error = `${model} ${res.status}: ${detail.replace(/\s+/g, " ").slice(0, 220)}`;
        if (res.status !== 400) break;
      } catch (e) {
        error = `${model}: ${e instanceof Error ? e.message : "request failed"}`;
        break;
      }
    }
  }
  return { model: models.at(-1)!, error, rateLimited, usedUp: rateLimited && usedUp };
}

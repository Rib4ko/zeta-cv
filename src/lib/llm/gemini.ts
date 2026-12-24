import { TEMPERATURE, type LlmReply, type LlmRequest } from "./types";

const TIMEOUT_MS = 30_000;
const MODEL = "gemini-3.5-flash-lite";
/**
 * Used when the first model is busy or has reached its daily limit. Google answers requests for
 * gemini-2.5-flash with 3.5 Flash-Lite and counts them there, so that one would be no backup.
 */
const BACKUP_MODEL = "gemini-3.1-flash-lite";

export async function askGemini(request: LlmRequest): Promise<LlmReply> {
  const model = process.env.GEMINI_MODEL?.trim() || MODEL;
  const reply = await askModel(model, request);
  if (reply.text || model === BACKUP_MODEL) return reply;
  console.error(`[ai] ${reply.error}`);
  const second = await askModel(BACKUP_MODEL, request);
  return { ...second, rateLimited: second.rateLimited || reply.rateLimited, usedUp: second.usedUp && reply.usedUp };
}

async function askModel(model: string, { system, user, schema, files = [] }: LlmRequest): Promise<LlmReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { model, error: "GEMINI_API_KEY is not configured." };

  // Google AI Studio and Vertex AI both hand out keys that start with "AQ.", and each key only works
  // at its own address. Older AI Studio keys start with "AIza".
  const endpoints = [
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    ...(apiKey.startsWith("AQ.")
      ? [`https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`]
      : []),
  ];
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [...files.map((inlineData) => ({ inlineData })), { text: user }] }],
    generationConfig: {
      temperature: TEMPERATURE,
      responseMimeType: "application/json",
      responseJsonSchema: schema.schema,
    },
  });
  const send = (endpoint: string) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  try {
    let res = await send(endpoints[0]);
    if ((res.status === 401 || res.status === 403) && endpoints[1]) res = await send(endpoints[1]);
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return {
        model,
        rateLimited: res.status === 429,
        usedUp: res.status === 429 && /PerDay/.test(detail),
        error: `${model} ${res.status}: ${detail.replace(/\s+/g, " ").slice(0, 220)}`,
      };
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    return text ? { model, text } : { model, error: `${model} returned an empty answer.` };
  } catch (e) {
    return { model, error: `${model}: ${e instanceof Error ? e.message : "request failed"}` };
  }
}

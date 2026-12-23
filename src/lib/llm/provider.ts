import { askGemini } from "./gemini";
import { askGroq } from "./groq";
import type { Asker, LlmRequest } from "./types";

export type LlmResult<T> = { value: T; model: string } | { value: null; rateLimited: boolean };

export function parseJson(raw: string): unknown {
  // Some models think out loud or wrap their answer in a code fence.
  const text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object in the answer.");
  return JSON.parse(text.slice(start, end + 1));
}

/** Asks each service in turn until one gives an answer that `read` accepts. */
export async function askLlm<T>(
  request: LlmRequest,
  read: (json: unknown) => T,
  askers: Asker[] = [askGemini, askGroq]
): Promise<LlmResult<T>> {
  let rateLimited = false;
  for (const ask of askers) {
    const reply = await ask(request);
    let error = reply.error;
    if (reply.text) {
      try {
        return { value: read(parseJson(reply.text)), model: reply.model };
      } catch (e) {
        error = e instanceof Error ? e.message : "Unreadable answer.";
      }
    }
    rateLimited ||= Boolean(reply.rateLimited);
    console.error(`[ai] ${reply.model} failed: ${error}`);
  }
  return { value: null, rateLimited };
}

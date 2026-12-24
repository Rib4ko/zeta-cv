import { askGemini } from "./gemini";
import { askGroq } from "./groq";
import type { Asker, LlmReply, LlmRequest } from "./types";

export type LlmResult<T> = { value: T; model: string } | { value: null; error: AiError };

/** Why no AI answered: too many requests just now, none left today, or something else. */
export type AiError = "busy" | "usedUp" | "failed";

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
  const limits: LlmReply[] = [];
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
    if (reply.rateLimited) limits.push(reply);
    console.error(`[ai] ${reply.model} failed: ${error}`);
  }
  if (!limits.length) return { value: null, error: "failed" };
  return { value: null, error: limits.every((l) => l.usedUp) ? "usedUp" : "busy" };
}

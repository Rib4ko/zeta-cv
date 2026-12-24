/** A document or picture the AI reads itself, in base64. */
export interface LlmFile {
  mimeType: string;
  data: string;
}

export interface LlmRequest {
  system: string;
  user: string;
  /** JSON schema of the answer. Every object lists all its keys as required (Groq strict mode). */
  schema: { name: string; schema: object };
  files?: LlmFile[];
}

export interface LlmReply {
  model: string;
  text?: string;
  error?: string;
  rateLimited?: boolean;
  /** Limited for the rest of the day, so waiting a minute does not help. */
  usedUp?: boolean;
}

export type Asker = (request: LlmRequest) => Promise<LlmReply>;

/** Low, because every option has to stay with the facts. The options differ in their instructions. */
export const TEMPERATURE = 0.2;

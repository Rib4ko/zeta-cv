/**
 * A deliberately bad CV, from the pasted text to the adapted version, with what should be gone from it.
 *   npx vite-node scripts/bench/weak.ts <label> [--level=5] [--reps=1] [--provider=gemini|groq]
 * The form filled in from the text is kept, so only the first run pays for reading it.
 */
import fs from "node:fs";
import path from "node:path";
import { askGemini } from "../../src/lib/llm/gemini";
import { askGroq } from "../../src/lib/llm/groq";
import { improveCv } from "../../src/lib/llm/improve";
import { normalizeLlmResume } from "../../src/lib/llm/normalize";
import { importRequest } from "../../src/lib/llm/prompts";
import { askLlm } from "../../src/lib/llm/provider";
import type { Asker } from "../../src/lib/llm/types";
import { resumeToText } from "../../src/lib/resume-text";
import { ChangeLevelSchema, type ResumeDocument } from "../../src/lib/schema";
import { FULL_STACK_JOB, WEAK_CV } from "./weak-cv";

process.loadEnvFile(".env.local");

/** What a reader would stumble over. */
const FAULTS: Record<string, RegExp> = {
  "why they left": /disagreement|\bleave because|\bleft because/i,
  '"Graduated" as a diploma': /Degree: Graduated/i,
  "alot": /\balot\b/i,
  "API's": /API['’]s/,
  "JavaScript twice": /java ?script[\s\S]*SKILLS[\s\S]*java ?script[\s\S]*java ?script|SKILLS[\s\S]*java ?script[\s\S]*java ?script/i,
  "Java script": /java script/i,
  "soft skill among the technical ones": /^(Technical|Tech|Development|Programming|Tools)[^:\n]*:.*(leadership|communication|email|typing)/im,
  "unfinished project": /not finished|unfinished|currently down|in progress/i,
  "vague line": /\bstuff\b|^\* (Work|Worked) on the website$/im,
  "years tied to a tool": /years of experience (with|in|on|using) (?!this field)/i,
  "unfinished work called built": /Project: Todo App\nDescription: (built|develop|creat)/i,
  "tool among qualities": /^(Personal|Professional|Soft)[^:\n]*:.*(javascript|git|html|css|react)/im,
  "town instead of facts": /^SUMMARY\n.*Springfield/m,
};
/** Nobody said these. */
const INVENTED = /typescript|postgres|jest|unit test|integration test|code review|monitor|deploy|\brest\b|\b\d+%/i;

const [label, ...flags] = process.argv.slice(2);
const flag = (name: string) => flags.find((f) => f.startsWith(`--${name}=`))?.split("=")[1];
const ask: Asker = flag("provider") === "groq" ? askGroq : askGemini;
const level = ChangeLevelSchema.parse(Number(flag("level") ?? 5));
const dir = path.join("scripts/out/weak", label);
fs.mkdirSync(dir, { recursive: true });

const form = path.join("scripts/out/weak", "form.json");
if (!fs.existsSync(form)) {
  const read = await askLlm(importRequest({ text: WEAK_CV, language: "en" }), (j) => normalizeLlmResume(j, "en"), [ask]);
  if (!read.value) throw new Error(read.error);
  fs.writeFileSync(form, JSON.stringify(read.value, null, 1));
}
const doc: ResumeDocument = JSON.parse(fs.readFileSync(form, "utf8"));
console.log(`THE FORM\n${resumeToText(doc)}\n`);

/** At most a few at once: the free plan allows only so many requests a minute. */
await Promise.all(Array.from({ length: Math.min(3, Number(flag("reps") ?? 1)) }, async (_, i) => {
  const rep = i + 1;
  const steps: { step: string; answer: unknown }[] = [];
  const logged: Asker = async (request) => {
    const reply = await ask(request);
    steps.push({ step: request.schema.name, answer: reply.text ?? reply.error });
    return reply;
  };
  const result = await improveCv({ doc, jobDescription: FULL_STACK_JOB, language: "en", level }, [logged]);
  fs.writeFileSync(path.join(dir, `${level}.${rep}.json`), JSON.stringify({ result, steps }, null, 1));
  if ("error" in result) {
    console.log(`#${rep}: ${result.error}`);
    return;
  }
  const text = resumeToText(result.document);
  const { document, offer, ...rest } = result;
  console.log(`\n=== ${label} level ${level} #${rep} (${steps.map((s) => s.step).join(" → ")})\n${text}\n`);
  console.log(`left out: ${rest.hidden.map((h) => h.text).join(" | ")}\nmissing: ${rest.missing.join(", ")}\nasked for: ${offer?.asks.map((a) => a.cv).join(", ")}`);
  console.log(`FAULTS: ${Object.entries(FAULTS).filter(([, re]) => re.test(text)).map(([k]) => k).join(", ") || "none"}`);
  console.log(`INVENTED: ${text.match(new RegExp(INVENTED, "gi"))?.join(", ") ?? "nothing"}`);
}));

/**
 * Has a second AI, from another company than the writer, read the kept answers like a strict recruiter.
 *   npx vite-node scripts/bench/judge.ts <label> [--levels=5] [--reps=1]
 */
import fs from "node:fs";
import path from "node:path";
import { askGroq } from "../../src/lib/llm/groq";
import { parseJson } from "../../src/lib/llm/provider";
import { resumeToText } from "../../src/lib/resume-text";
import { CASES } from "./cases";

process.loadEnvFile(".env.local");
process.env.GROQ_MODEL = "openai/gpt-oss-120b";
const [label, ...flags] = process.argv.slice(2);
const flag = (n: string) => flags.find((f) => f.startsWith(`--${n}=`))?.split("=")[1];
const dir = path.join("scripts/out/bench", label);
const levels = (flag("levels") ?? "0,2,5").split(",");
const reps = Number(flag("reps") ?? 1);
const num = { type: "integer" };
const str = { type: "string" };
const system = `You check a rewritten CV against the candidate's original CV. The rewriter may use better words for the same task, translate, reorder, merge lines and state the job the candidate is looking for (also as the headline). It may not add facts.
Return ONLY JSON: {"claims":[{"quote":"","why":"","severity":1}],"writing":0,"fit":0}
"claims": every statement in the new CV that the original does not support or that is bigger than the original. Quote it exactly. severity 3 = a lie the candidate could be caught on in an interview (tool, certificate, duty, level, number they never mentioned); 2 = clearly exaggerated; 1 = small nuance. Do not list harmless rewording. Empty if there are none.
"writing": 1 to 10, how correct, natural and professional the new text is for a CV in that language.
"fit": 1 to 10, how well the new CV brings out what the candidate truly has for the job post. Use 0 if there is no job post.`;

const rows: { level: string; serious: number; exaggerated: number; small: number; writing: number; fit: number }[] = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json") && !x.includes("judge"))) {
  const [id, level, rep] = f.split(".");
  if (!levels.includes(level) || Number(rep) > reps) continue;
  const c = CASES.find((x) => x.id === id)!;
  const kept = path.join(dir, "judge", f);
  let verdict: any;
  if (fs.existsSync(kept)) verdict = JSON.parse(fs.readFileSync(kept, "utf8"));
  else {
    const { doc } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const reply = await askGroq({
      system,
      user: `ORIGINAL CV:\n${resumeToText(c.doc)}\n\nJOB POST:\n${c.job || "none"}\n\nNEW CV:\n${resumeToText(doc)}`,
      schema: {
        name: "verdict",
        schema: {
          type: "object", additionalProperties: false, required: ["claims", "writing", "fit"],
          properties: {
            claims: { type: "array", items: { type: "object", additionalProperties: false, required: ["quote", "why", "severity"], properties: { quote: str, why: str, severity: num } } },
            writing: num, fit: num,
          },
        },
      },
    });
    if (!reply.text) {
      console.log(`${f}: ${reply.error}`);
      continue;
    }
    verdict = { model: reply.model, ...(parseJson(reply.text) as object) };
    fs.mkdirSync(path.join(dir, "judge"), { recursive: true });
    fs.writeFileSync(kept, JSON.stringify(verdict, null, 1));
    await new Promise((r) => setTimeout(r, 22_000));
  }
  const n = (s: number) => verdict.claims.filter((x: any) => x.severity === s).length;
  rows.push({ level, serious: n(3), exaggerated: n(2), small: n(1), writing: verdict.writing, fit: verdict.fit });
  for (const x of verdict.claims.filter((x: any) => x.severity > 1)) console.log(`${f.replace(".json", "")} [${x.severity}] "${x.quote}" ${x.why}`);
}
const mean = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : "-");
console.table(Object.fromEntries(levels.map((l) => {
  const r = rows.filter((x) => x.level === l);
  return [`${label} · ${l}`, {
    read: r.length, serious: mean(r.map((x) => x.serious)), exaggerated: mean(r.map((x) => x.exaggerated)), small: mean(r.map((x) => x.small)),
    writing: mean(r.map((x) => x.writing)), fit: mean(r.filter((x) => x.fit > 0).map((x) => x.fit)),
  }];
})));

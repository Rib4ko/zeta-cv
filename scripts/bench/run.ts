/**
 * Improves every test CV with every option and keeps the answers in scripts/out/bench/<label>.
 *   npx vite-node scripts/bench/run.ts <label> [--provider=gemini|groq] [--cases=a,b] [--levels=0,2,5] [--reps=1]
 * Answers that exist already are kept, so a run that hits a daily limit can be continued later.
 */
import fs from "node:fs";
import path from "node:path";
import { CHANGE_LEVELS } from "../../src/lib/change-level";
import { askGemini } from "../../src/lib/llm/gemini";
import { askGroq } from "../../src/lib/llm/groq";
import { improveCv } from "../../src/lib/llm/improve";
import type { Asker } from "../../src/lib/llm/types";
import { CASES } from "./cases";

process.loadEnvFile(".env.local");
const [label, ...flags] = process.argv.slice(2);
const flag = (name: string) => flags.find((f) => f.startsWith(`--${name}=`))?.split("=")[1];
const groq = flag("provider") === "groq";
if (flag("model")) process.env[groq ? "GROQ_MODEL" : "GEMINI_MODEL"] = flag("model");
const only = flag("cases")?.split(",");
const levels = CHANGE_LEVELS.filter((l) => (flag("levels") ?? "0,2,5").split(",").includes(String(l)));
const reps = Number(flag("reps") ?? 1);
const pause = Number(flag("pause") ?? 3) * 1000;
const dir = path.join("scripts/out/bench", label);
fs.mkdirSync(dir, { recursive: true });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Remembers which model answered, and what each step asked and got. */
let log: { step: string; model: string; answer: unknown }[] = [];
const ask: Asker = async (request) => {
  const reply = await (groq ? askGroq : askGemini)(request);
  log.push({ step: request.schema.name, model: reply.model, answer: reply.text ?? reply.error });
  return reply;
};

for (let rep = 1; rep <= reps; rep++) {
  for (const c of CASES.filter((x) => !only || only.includes(x.id))) {
    for (const level of levels) {
      if (!c.job && level === 5) continue;
      const file = path.join(dir, `${c.id}.${level}.${rep}.json`);
      if (fs.existsSync(file)) continue;
      for (let attempt = 1; attempt <= 3; attempt++) {
        log = [];
        const start = performance.now();
        const result = await improveCv({ doc: c.doc, jobDescription: c.job, language: c.language, level }, [ask]);
        const ms = Math.round(performance.now() - start);
        if ("document" in result) {
          const { document: doc, missing } = result;
          const model = [...new Set(log.map((l) => l.model))].join(" + ");
          fs.writeFileSync(file, JSON.stringify({ model, ms, missing, doc, log }, null, 1));
          console.log(`${c.id} level ${level} #${rep}: ${log.map((l) => l.step).join(" → ")}, ${model}, ${(ms / 1000).toFixed(1)}s`);
          break;
        }
        console.log(`  ${c.id} ${level}: ${result.error}, attempt ${attempt}`);
        await wait(result.error === "busy" ? 45_000 : 5_000);
      }
      await wait(pause);
    }
  }
}

/**
 * Runs the kept AI answers through the app as it is now. It costs no requests, so it shows what a
 * change in the checks does. A question the kept run never asked gets no answer.
 *   npx vite-node scripts/bench/replay.ts <label>
 */
import fs from "node:fs";
import path from "node:path";
import { improveCv } from "../../src/lib/llm/improve";
import type { Asker } from "../../src/lib/llm/types";
import { ChangeLevelSchema } from "../../src/lib/schema";
import { CASES } from "./cases";

const dir = path.join("scripts/out/bench", process.argv[2]);
console.error = () => {};
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const [id, level] = f.split(".");
  const c = CASES.find((x) => x.id === id)!;
  const { log, doc: then } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const left = [...log];
  const ask: Asker = async ({ schema }) => {
    const at = left.findIndex((l) => l.step === schema.name);
    const [kept] = at === -1 ? [] : left.splice(at, 1);
    return kept ? { model: kept.model, text: kept.answer } : { model: "kept", error: "never asked" };
  };
  const result = await improveCv({ doc: c.doc, jobDescription: c.job, language: c.language, level: ChangeLevelSchema.parse(Number(level)) }, [ask]);
  if ("error" in result) console.log(`${f}: ${result.error}`);
  else {
    const lines = (d: typeof then) => [d.summary, ...d.experience.flatMap((e: any) => [e.period, ...e.bullets]), ...d.projects.map((p: any) => p.description), ...d.skills.map((s: any) => `${s.group}: ${s.items.join(", ")}`)];
    const [before, now] = [lines(then), lines(result.document)];
    console.log(`\n# ${f}\n${before.filter((x) => !now.includes(x)).map((x) => `- ${x}`).join("\n")}\n${now.filter((x) => !before.includes(x)).map((x) => `+ ${x}`).join("\n")}`);
  }
}

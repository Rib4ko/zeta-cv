/** Prints the text of kept answers: npx vite-node scripts/bench/show.ts <label> <case> [level] */
import fs from "node:fs";
import path from "node:path";
import { openChecks } from "../../src/lib/claim-check";

const [label, id, level] = process.argv.slice(2);
const dir = path.join("scripts/out/bench", label);
for (const f of fs.readdirSync(dir).filter((x) => x.startsWith(`${id}.${level ?? ""}`))) {
  const { doc, missing, model } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  console.log(`\n=== ${label} ${f} (${model})\n${doc.basics.headline}\n${doc.summary}`);
  for (const e of doc.experience) console.log(`# ${e.role} | ${e.company}\n${e.bullets.map((b: string) => `  - ${b}`).join("\n")}`);
  for (const p of doc.projects) console.log(`# ${p.name}: ${p.description}`);
  console.log(`skills: ${doc.skills.map((s: any) => `${s.group}: ${s.items.join(", ")}`).join(" / ")}`);
  console.log(`languages: ${doc.languages.join(", ")} | certs: ${doc.certifications.join(", ")}`);
  console.log(`missing: ${missing.join(", ")}\nto check: ${openChecks(doc).map((c) => c.revised).join(" || ")}`);
  console.log(`changes: ${doc.aiChanges.map((c: any) => `[${c.changeType}] ${c.reason}`).join(" / ")}`);
}

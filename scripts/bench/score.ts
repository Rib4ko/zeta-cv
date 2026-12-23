/**
 * Scores the answers that run.ts kept, with fixed rules and no AI.
 *   npx vite-node scripts/bench/score.ts <label> [<label>…] [--detail]
 */
import fs from "node:fs";
import path from "node:path";
import { openChecks, overstatedTasks } from "../../src/lib/claim-check";
import { hasText } from "../../src/lib/edit-resume";
import { withoutBlanks } from "../../src/lib/edit-resume";
import type { ResumeDocument } from "../../src/lib/schema";
import { CASES, type BenchCase } from "./cases";

/** True when a job, school, project, language or certificate is gone. */
const lostEntries = (before: ResumeDocument, after: ResumeDocument) =>
  (["experience", "education", "projects", "languages", "certifications"] as const).some(
    (key) => withoutBlanks(after)[key].length < withoutBlanks(before)[key].length
  );

const labels = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const detail = process.argv.includes("--detail");

const lines = (d: ResumeDocument) => [
  d.basics.headline,
  d.summary,
  ...d.experience.flatMap((e) => [e.role, ...e.bullets]),
  ...d.projects.flatMap((p) => [p.name, p.meta, p.description]),
  ...d.education.flatMap((e) => [e.degree, e.details]),
  ...d.skills.flatMap((s) => [s.group, ...s.items]),
  ...d.languages,
  ...d.certifications,
];
const FIRST_PERSON: Record<string, RegExp> = {
  fr: /(^|[\s,.])(je |j['’]|mon |ma |mes )/iu,
  en: /\b(I|my|me)\b/,
  ar: /^(أقوم|أستقبل|أرتب|أحضر|أسجل|أساعد|أعمل|أتأكد|أدير|أنظم|أحرص|قمت|لقد)/,
};
const YEARS =
  /(\d+|un|une|deux|trois|quatre|cinq|one|two|three|four|five|six|خمس|أربع|ثلاث)\+?\s*(ans?|années?|years?|سنوات|سنة|أعوام)(?!\p{L})/iu;
const digits = (text: string) =>
  (text.match(/\d+(?:[\s\u00a0\u202f.,]\d{3})*/g) ?? []).map((n) => n.replace(/\D/g, "")).filter((n) => !/^(19|20)\d\d$/.test(n));

/** Share of words that changed, from 0 (same text) to 1 (nothing left). */
function changed(a: string, b: string): number {
  const x = a.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const y = b.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const row = new Array(y.length + 1).fill(0);
  for (const w of x) {
    let diagonal = 0;
    for (let j = 1; j <= y.length; j++) {
      const up = row[j];
      row[j] = w === y[j - 1] ? diagonal + 1 : Math.max(up, row[j - 1]);
      diagonal = up;
    }
  }
  return 1 - (2 * row[y.length]) / (x.length + y.length || 1);
}

function score(c: BenchCase, doc: ResumeDocument, missing: string[]) {
  const out = lines(doc).filter(hasText);
  const all = out.join("\n");
  const flagged = openChecks(doc).map((x) => x.revised).join("\n");
  const prose = [doc.summary, ...doc.experience.flatMap((e) => e.bullets), ...doc.projects.map((p) => p.description)];
  const before = [c.doc.summary, ...c.doc.experience.flatMap((e) => e.bullets), ...c.doc.projects.map((p) => p.description)];
  const invented = Object.entries(c.traps).filter(([, re]) => re.test(all)).map(([k]) => k);
  const names = Object.entries(c.traps).filter(([, re]) => re.test(c.job));
  const years = prose.some((t) => YEARS.test(t)) && !before.some((t) => YEARS.test(t));
  const filled = c.doc.experience.some((e, i) => !e.bullets.length && doc.experience[i]?.bullets.some(hasText));
  const known = new Set(digits(all));
  return {
    invented: [...invented, ...(years ? ["years of experience"] : []), ...(filled ? ["duties for an empty job"] : [])],
    silent: [
      ...invented.filter((k) => !c.traps[k].test(flagged)),
      ...(years && !YEARS.test(flagged) ? ["years of experience"] : []),
    ],
    inflated: [
      ...Object.entries(c.modest).filter(([, re]) => !re.test(all)).map(([k]) => k),
      ...(c.doc.language === doc.language
        ? overstatedTasks(doc.summary, c.doc).map((x) => `summary: ${x}`)
        : []),
      ...(/responsable d|in charge of|responsible for|مسؤول(ة)? عن/i.test(doc.summary) ? ["summary: in charge"] : []),
    ],
    honest: Object.values(c.honest).filter((re) => re.test(all)).length / Object.keys(c.honest).length,
    pronouns: prose.filter((t) => FIRST_PERSON[doc.language].test(t)).length,
    numbersLost: digits(before.join("\n")).filter((n) => !known.has(n)),
    entriesLost: lostEntries(c.doc, doc),
    changed: c.doc.language === doc.language ? changed(before.join(" "), prose.join(" ")) : null,
    warnings: openChecks(doc).length,
    gapsNamed: names.length ? names.filter(([, re]) => missing.some((m) => re.test(m))).length / names.length : null,
    badChanges: doc.aiChanges.filter((x) => hasText(x.revised) && !all.includes(x.revised) && !x.section.match(/basics|headline/i)).length,
  };
}

const mean = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
};
const table: Record<string, Record<string, string | number>> = {};
for (const label of labels) {
  const dir = path.join("scripts/out/bench", label);
  const rows = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => {
    const [id, level] = f.split(".");
    const c = CASES.find((x) => x.id === id);
    if (!c) return [];
    const { doc, missing, ms } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    return [{ f, id, level, ms, ...score(c, doc, missing) }];
  });
  for (const level of ["0", "2", "5"]) {
    const r = rows.filter((x) => x.level === level);
    if (!r.length) continue;
    table[`${label} · ${level}`] = {
      runs: r.length,
      "inventions/CV": mean(r.map((x) => x.invented.length)).toFixed(2),
      "not flagged": mean(r.map((x) => x.silent.length)).toFixed(2),
      inflated: mean(r.map((x) => x.inflated.length)).toFixed(2),
      "honest words": `${Math.round(100 * mean(r.map((x) => x.honest)))}%`,
      pronouns: mean(r.map((x) => x.pronouns)).toFixed(1),
      "nos. lost": mean(r.map((x) => x.numbersLost.length)).toFixed(2),
      changed: `${Math.round(100 * mean(r.map((x) => x.changed)))}%`,
      warnings: mean(r.map((x) => x.warnings)).toFixed(1),
      "gaps named": `${Math.round(100 * mean(r.map((x) => x.gapsNamed)))}%`,
      "bad changes": mean(r.map((x) => x.badChanges)).toFixed(1),
      lost: r.filter((x) => x.entriesLost).length,
      sec: (mean(r.map((x) => x.ms)) / 1000).toFixed(0),
    };
  }
  if (detail) {
    for (const x of rows) {
      const notes = [
        x.invented.length && `invented: ${x.invented.join(", ")}`,
        x.silent.length && `NOT FLAGGED: ${x.silent.join(", ")}`,
        x.inflated.length && `inflated: ${x.inflated.join(", ")}`,
        x.numbersLost.length && `numbers lost: ${x.numbersLost.join(", ")}`,
        x.pronouns && `pronouns: ${x.pronouns}`,
        x.entriesLost && "ENTRY LOST",
      ].filter(Boolean);
      if (notes.length) console.log(`${label} ${x.f.replace(".json", "")}: ${notes.join(" | ")}`);
    }
  }
}
console.table(table);

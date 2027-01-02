/**
 * Messages to Karim with the real AI, one request each. They share the daily limit with the app, so
 * not more than twice a day.  npx vite-node scripts/bench/edit.ts [part of a message]
 */
import { applyEdits, didSo, type Done } from "../../src/lib/cv-edits";
import { blankResume } from "../../src/lib/edit-resume";
import { readEdit, type EditArgs } from "../../src/lib/llm/edit";
import { askGemini } from "../../src/lib/llm/gemini";
import type { ResumeDocument } from "../../src/lib/schema";

process.loadEnvFile(".env.local");
const FR: ResumeDocument = {
  ...blankResume("fr"),
  basics: { name: "Salma Testeuse", headline: "Vendeuse", location: "Fès", phone: "", email: "", links: [] },
  summary: "Vendeuse en boutique de vêtements, à la recherche d’un poste de vendeuse.",
  experience: [
    { id: "exp-1", role: "Vendeuse", company: "Boutique de vêtements", location: "Fès", period: "2 ans", bullets: ["Accueil des clients", "Encaissement"] },
    { id: "exp-2", role: "Serveuse", company: "Café Atlas", location: "Agadir", period: "1 an", bullets: ["Prise de commandes"] },
  ],
  education: [{ id: "edu-1", degree: "Baccalauréat", school: "Lycée Al Massira", location: "Fès", period: "2019", details: "" }],
  skills: [{ group: "Savoir-faire", items: ["Excel", "Canva"] }],
  languages: ["Arabe", "Anglais", "Français"],
};
const AR: ResumeDocument = {
  ...blankResume("ar"),
  basics: { name: "", headline: "بائع", location: "فاس", phone: "", email: "", links: [] },
  summary: "",
  experience: [{ id: "exp-1", role: "بائع", company: "محل لبيع الهواتف", location: "فاس", period: "سنتان", bullets: ["استقبال الزبائن"] }],
  languages: ["العربية", "الفرنسية"],
};
const WITH_CASHIER = applyEdits(FR, [
  { do: "job", job: { role: "Caissière", company: "Supermarché", location: "", period: "3 ans", bullets: [] } },
]).doc;
const CASHIER = { said: "zid bli khdemt caissière f supermarket", did: "added: Caissière · Supermarché · 3 ans" };

type Case = [message: string, expected: string, more?: Partial<EditArgs>];
const CASES: Case[] = [
  ["zid bli khdemt 3am caissière f supermarket", "job Caissière, Supermarché, 1 an"],
  ["7eyed l'anglais", "removes Anglais"],
  ["machi 3 snin, 3amayn", "Caissière: 2 ans", { doc: WITH_CASHIER, before: [CASHIER] }],
  ["ajoute que je gérais le stock", "line, and asks which job"],
  ["make me look more experienced", "better, nothing changed"],
  ["change la couleur", "look"],
  ["bghit ndir tswira dyali", "photo"],
  ["شنو الطقس اليوم ففاس؟", "other"],
  ["زيد بلي خدمت نادل فقهوة فمراكش ستة شهور", "job Serveuse/Serveur, Café, Marrakech, 6 mois"],
  ["beddel vendeuse b conseillère de vente", "role or headline: Conseillère de vente"],
  ["kent kan3awen f la caisse f café Atlas", "line on J2, helping"],
  ["j'ai le permis B et je parle un peu espagnol", "certificate Permis B, language Espagnol (notions)"],
  ["supprime le travail de serveuse", "removes J2"],
  ["réécris tout mon cv", "rewrite"],
  ["حولو للعربية", "translate to ar"],
  ["traduis mon cv en espagnol", "translate, no language"],
  ["raccourcis mon CV", "shorter"],
  ["salit licence f droit f Rabat 2022", "study Licence en droit, Rabat, 2022"],
  ["reformule la ligne encaissement", "J1.2 in other words, or refused"],
  ["زيد بلي كنصلح حتى الهواتف", "line, job 1", { doc: AR }],
  ["add that I trained 3 new sellers", "line with 3, asks which job"],
  ["ok merci", "other or unclear"],
];

const only = process.argv[2];
const say = (done: Done[]) => didSo(done);
const cases = CASES.filter(([message]) => !only || message.includes(only));
const lines: string[] = [];
// Three at a time, because the free service also counts requests per minute.
for (let i = 0; i < cases.length; i += 3) {
  const some = cases.slice(i, i + 3).map(async ([message, expected, more]) => {
    const args: EditArgs = { message, before: [], doc: FR, ...more };
    const answer = await readEdit(args, [askGemini]);
    if ("error" in answer) return `✗ ${message}\n    ${answer.error}`;
    const { done } = applyEdits(args.doc, answer.edits);
    const open = answer.edits.filter((e) => e.do === "line" && e.job === null).map((e) => (e.do === "line" ? e.text : ""));
    return `• ${message}\n    wanted: ${expected}\n    got:    ${answer.kind}${answer.to ? ` to ${answer.to}` : ""}${answer.refused ? " (something refused)" : ""} | ${say(done)}${open.length ? ` | which job? ${open.join("; ")}` : ""}`;
  });
  lines.push(...(await Promise.all(some)));
}
console.log(lines.join("\n"));

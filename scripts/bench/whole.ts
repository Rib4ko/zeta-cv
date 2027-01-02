/**
 * Writes a CV again, makes it shorter and translates it, with the real AI, and shows what changed.
 * About 4 to 6 of the free requests of the day, so not more than twice a day.
 * npx vite-node scripts/bench/whole.ts [rewrite|shorter|translate]
 */
import { blankResume } from "../../src/lib/edit-resume";
import { askGemini } from "../../src/lib/llm/gemini";
import { improveCv, shortenCv } from "../../src/lib/llm/improve";
import type { ResumeDocument } from "../../src/lib/schema";
import { planWhole, whatChanged, WHOLE_KINDS } from "../../src/lib/whole-cv";

process.loadEnvFile(".env.local");
const CV: ResumeDocument = {
  ...blankResume("fr"),
  basics: { name: "Salma Testeuse", headline: "Vendeuse", location: "Fès", phone: "", email: "", links: [] },
  summary: "Vendeuse dans une boutique de vêtements à Fès, avec une pratique de l'accueil des clients, du conseil et de l'encaissement au quotidien. Titulaire du baccalauréat, à la recherche d'un poste de vendeuse.",
  experience: [
    {
      id: "exp-1", role: "Vendeuse", company: "Boutique Lina", location: "Fès", period: "2 ans",
      bullets: [
        "Accueil des clients à leur arrivée dans la boutique",
        "Conseil aux clients pour les aider à bien choisir leurs vêtements",
        "je fait la caisse et je compte l'argent le soir",
        "Rangement des rayons et remise en place des articles après les essayages",
        "des fois j'aide pour la commande des articles",
      ],
    },
    { id: "exp-2", role: "Serveuse", company: "Café Atlas", location: "Fès", period: "1 an", bullets: ["Prise de commandes", "Service de 15 tables"] },
  ],
  education: [{ id: "edu-1", degree: "Baccalauréat", school: "Lycée Al Massira", location: "Fès", period: "2019", details: "" }],
  skills: [{ group: "Savoir-faire", items: ["Excel", "Encaissement"] }],
  languages: ["Arabe", "Français", "Anglais (notions)"],
};

const only = process.argv[2];
const report = await Promise.all(
  WHOLE_KINDS.filter((kind) => !only || kind === only).map(async (kind) => {
    const plan = planWhole(kind, "ar", CV, null);
    if ("ready" in plan) return kind;
    const body = plan.body as Parameters<typeof improveCv>[0];
    const started = Date.now();
    const result = kind === "shorter" ? await shortenCv(body, [askGemini]) : await improveCv(body, [askGemini]);
    if ("error" in result) return `== ${kind}: ${result.error}`;
    const { document } = result;
    const seen = kind === "translate"
      ? JSON.stringify({ ...document, aiChanges: [] }, null, 1)
      : whatChanged(CV, document, document.aiChanges, result.hidden).map((d) => `  ${d.how}: ${d.was ? `${d.was}\n      -> ` : ""}${d.text}`).join("\n");
    const open = document.aiChanges.filter((c) => c.ungroundedClaim).map((c) => c.revised);
    return `== ${kind} (${Math.round((Date.now() - started) / 1000)} s)${open.length ? ` to check: ${open.join(" | ")}` : ""}\n${seen}`;
  })
);
console.log(report.join("\n\n"));

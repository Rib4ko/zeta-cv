/**
 * Made-up people applying in their own trade and in another one, with the score before and after.
 *   npx vite-node scripts/bench/fields.ts <label> [case,case]
 */
import fs from "node:fs";
import path from "node:path";
import { askState, atsScore } from "../../src/lib/ats-score";
import { askGemini } from "../../src/lib/llm/gemini";
import { improveCv } from "../../src/lib/llm/improve";
import type { Asker } from "../../src/lib/llm/types";
import type { ResumeDocument, ResumeLanguage } from "../../src/lib/schema";
import { person } from "./cases";

process.loadEnvFile(".env.local");

interface FieldCase {
  id: string;
  language: ResumeLanguage;
  field: "same" | "close" | "different";
  doc: ResumeDocument;
  job: string;
  /** Has no place on a CV for this job. */
  unrelated?: RegExp;
}

export const PEOPLE: FieldCase[] = [
  {
    id: "ai-to-hotel", language: "fr", field: "different", unrelated: /pytorch|airflow|docker|fraude|machine learning|sql\b/i,
    doc: person({
      language: "fr", name: "Yassine Testeur", headline: "Ingénieur IA", location: "Casablanca",
      summary: "Ingénieur en intelligence artificielle avec 3 ans d'expérience en machine learning.",
      jobs: [
        ["Ingénieur IA", "DataNova", "Casablanca", "2023 - présent", [
          "Développement de modèles de détection de fraude avec PyTorch",
          "Déploiement de chatbots LLM pour le service client de 3 banques",
          "Présentation des solutions aux clients et collecte de leurs besoins",
          "Mise en place de pipelines de données avec Airflow et Docker"]],
        ["Stagiaire data scientist", "Atlas Telecom", "Rabat", "2022", [
          "Nettoyage de données clients en SQL", "Création de tableaux de bord Power BI pour l'équipe commerciale"]],
      ],
      schools: [["Diplôme d'ingénieur en informatique", "ENSIAS", "Rabat", "2019 - 2022"]],
      projects: [["Classification d'images médicales", "Réseau de neurones pour classer des radios avec PyTorch"]],
      skills: ["Python", "PyTorch", "SQL", "Airflow", "Docker", "Power BI"], languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (courant)"],
    }),
    job: `Commercial (H/F) - Hôtel 4 étoiles, Marrakech
Missions : prospection de nouveaux clients (entreprises et agences de voyages), négociation des tarifs, fidélisation de la clientèle, organisation de séminaires, visites de l'hôtel, reporting hebdomadaire.
Profil : Bac+2 minimum en commerce ou tourisme, français et anglais courants, maîtrise d'Excel, Opera PMS serait un plus, permis B exigé.`,
  },
  {
    id: "accountant-to-shop", language: "fr", field: "different", unrelated: /\btva\b|\bcnss\b/i,
    doc: person({
      language: "fr", name: "Imane Testeuse", headline: "Aide comptable", location: "Fès",
      jobs: [["Aide comptable", "Cabinet Zellij", "Fès", "2021 - présent", [
        "Saisie des factures dans Sage", "Préparation des déclarations de TVA", "Déclarations CNSS des salariés",
        "Accueil des clients du cabinet et réponse à leurs questions", "Suivi des encaissements et relance des clients en retard"]]],
      schools: [["DUT Techniques de management", "EST Fès", "Fès", "2019 - 2021"]],
      skills: ["Sage", "Excel", "TVA"], languages: ["Arabe (langue maternelle)", "Français (bon niveau)"],
    }),
    job: `Responsable de boutique prêt-à-porter, Fès
Vous animez une équipe de 4 vendeurs, accueillez et conseillez les clients, gérez la caisse, les stocks et le merchandising, et suivez le chiffre d'affaires. Excel demandé. Expérience en vente souhaitée. Arabe et français.`,
  },
  {
    id: "waiter-to-calls", language: "fr", field: "different",
    doc: person({
      language: "fr", name: "Karim Testeur", headline: "Serveur", location: "Tanger",
      jobs: [["Serveur", "Café Marina", "Tanger", "2020 - 2024", [
        "je prends les commandes de 60 clients par service", "je dresse les tables et je porte les plateaux",
        "je règle les réclamations des clients", "j'encaisse avec le logiciel de caisse"]]],
      schools: [["Baccalauréat lettres", "Lycée Ibn Battouta", "Tanger", "2019"]],
      skills: ["Service en salle", "Caisse"], languages: ["Arabe (langue maternelle)", "Français (courant)", "Espagnol (notions)"],
    }),
    job: `Téléconseiller francophone, centre d'appels, Tanger
Réception d'appels, traitement des réclamations, saisie des informations dans le CRM, atteinte des objectifs qualité. Français courant exigé, aisance avec l'informatique, espagnol apprécié. Bac minimum.`,
  },
  {
    id: "developer", language: "en", field: "same",
    doc: person({
      language: "en", name: "Nora Tester", headline: "Web developer", location: "Rabat",
      jobs: [["Web developer", "Pixel Rif", "Rabat", "2022 - present", [
        "Built online shops with React and Node.js", "fix bugs reported by customers", "wrote the documentation of the API"]]],
      schools: [["Bachelor in computer science", "Mohammed V University", "Rabat", "2022"]],
      skills: ["React", "Node.js", "Git", "WordPress"], languages: ["Arabic (native)", "English (fluent)"],
    }),
    job: `Full-stack developer, Casablanca (remote possible)
You build features in React and TypeScript, design REST APIs with Node.js, write automated tests and review code. PostgreSQL and Docker required, AWS is a plus. Fluent English.`,
  },
  {
    id: "nurse", language: "fr", field: "same",
    doc: person({
      language: "fr", name: "Hajar Testeuse", headline: "Infirmière", location: "Agadir",
      jobs: [["Infirmière polyvalente", "Clinique Souss", "Agadir", "2021 - présent", [
        "Administration des traitements prescrits", "Prise des constantes et suivi des dossiers des patients", "Pansements et injections"]]],
      schools: [["Licence en soins infirmiers", "ISPITS Agadir", "Agadir", "2018 - 2021"]],
      skills: ["Pansements", "Perfusions"], languages: ["Arabe (langue maternelle)", "Amazigh (langue maternelle)", "Français (courant)"],
    }),
    job: `Infirmier(ère) au service de réanimation, clinique privée, Casablanca
Surveillance des patients sous ventilation, administration des traitements, tenue du dossier patient, gestion des urgences. Diplôme d'État ou licence en soins infirmiers exigé. Formation AFGSU appréciée.`,
  },
  {
    id: "driver-ar-to-fr", language: "fr", field: "close",
    doc: person({
      language: "ar", name: "عمر تجربة", headline: "سائق توصيل", location: "الدار البيضاء",
      jobs: [["سائق توصيل", "شركة سريع", "الدار البيضاء", "2021 - الآن", [
        "توصيل 40 طرد في اليوم للزبائن", "تحميل السيارة وترتيب الطرود", "استلام المبالغ من الزبائن"]]],
      schools: [["شهادة البكالوريا", "ثانوية الخوارزمي", "الدار البيضاء", "2018"]],
      skills: ["السياقة", "خرائط Google"], languages: ["العربية (اللغة الأم)", "الفرنسية (متوسط)"], certifications: ["رخصة السياقة صنف B"],
    }),
    job: `Agent logistique, entrepôt, Casablanca
Réception et contrôle des marchandises, préparation des commandes, chargement des camions, inventaires, saisie sur WMS. Permis B exigé, CACES apprécié. Niveau bac.`,
  },
];

const [label, only] = process.argv.slice(2);
if (label) {
  const dir = path.join("scripts/out/fields", label);
  fs.mkdirSync(dir, { recursive: true });
  const bullets = (doc: ResumeDocument) => doc.experience.map((e) => `   ${e.role} (${e.period})\n${e.bullets.map((b) => `     - ${b}`).join("\n")}`).join("\n");
  const run = async (c: FieldCase) => {
    let calls = 0;
    const ask: Asker = (r) => (calls++, askGemini(r));
    const result = await improveCv({ doc: c.doc, jobDescription: c.job, language: c.language, level: 5 }, [ask]);
    if ("error" in result) return `### ${c.id}: ${result.error}`;
    fs.writeFileSync(path.join(dir, `${c.id}.json`), JSON.stringify(result, null, 1));
    const { document: d, offer, hidden } = result;
    const left = c.unrelated ? JSON.stringify([d.summary, d.experience, d.projects, d.skills]).match(new RegExp(c.unrelated, "gi")) : null;
    return [
      `### ${c.id}: field ${offer?.field} (expected ${c.field}), ${calls} requests, score ${offer && atsScore(c.doc, offer)} → ${offer && atsScore(d, offer)}${left ? `, STILL THERE: ${left}` : ""}`,
      `   ${d.basics.headline} | ${d.summary}`, bullets(d),
      `   projects: ${d.projects.map((p) => p.name)} | skills: ${d.skills.map((s) => `${s.group}: ${s.items.join(", ")}`).join(" / ")}`,
      `   asks: ${offer?.asks.map((a) => `${a.cv}[${a.kind}${a.must ? "!" : ""} ${askState(c.doc, a)}→${askState(d, a)}]`).join(", ")}`,
      `   hidden: ${hidden.map((h) => h.text).join(" | ")}`,
      `   to check: ${d.aiChanges.filter((x) => x.ungroundedClaim).map((x) => x.revised).join(" | ")}`,
    ].join("\n");
  };
  const list = PEOPLE.filter((c) => !only || only.split(",").includes(c.id));
  console.log((await Promise.all(list.map(run))).join("\n\n"));
}

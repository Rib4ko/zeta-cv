import { blankResume } from "../edit-resume";
import { ResumeDocumentSchema, type ResumeDocument } from "../schema";
import type { TailorResponse } from "@/app/api/tailor/route";
import answer from "./example-answer.json";

/** A made-up person and job, so a test page can be tried without a CV and without using the AI. */
export const EXAMPLE_POST = `Commercial (H/F) - Hôtel 4 étoiles, Marrakech
Missions : prospection de nouveaux clients (entreprises et agences de voyages), négociation des tarifs, fidélisation de la clientèle, organisation de séminaires, reporting hebdomadaire.
Profil : Bac+2 minimum en commerce ou tourisme, français et anglais courants, maîtrise d'Excel, Opera PMS serait un plus, permis B exigé.`;

export const EXAMPLE_CV: ResumeDocument = ResumeDocumentSchema.parse({
  ...blankResume("fr"),
  basics: {
    name: "Yassine Testeur",
    headline: "Ingénieur IA",
    location: "Casablanca",
    phone: "+212 6 00 11 22 33",
    email: "test@example.com",
    links: [],
  },
  summary: "Ingénieur en intelligence artificielle avec 3 ans d'expérience en machine learning.",
  experience: [
    {
      id: "exp-1", role: "Ingénieur IA", company: "DataNova", location: "Casablanca", period: "2023 - présent",
      bullets: [
        "Développement de modèles de détection de fraude avec PyTorch",
        "Déploiement de chatbots LLM pour le service client de 3 banques",
        "Présentation des solutions aux clients et collecte de leurs besoins",
        "Mise en place de pipelines de données avec Airflow et Docker",
      ],
    },
    {
      id: "exp-2", role: "Stagiaire data scientist", company: "Atlas Telecom", location: "Rabat", period: "2022",
      bullets: ["Nettoyage de données clients en SQL", "Création de tableaux de bord Power BI pour l'équipe commerciale"],
    },
  ],
  projects: [
    { id: "proj-1", name: "Classification d'images médicales", meta: "", description: "Réseau de neurones pour classer des radios avec PyTorch" },
  ],
  education: [
    { id: "edu-1", degree: "Diplôme d'ingénieur en informatique", school: "ENSIAS", location: "Rabat", period: "2019 - 2022", details: "" },
  ],
  skills: [{ group: "Outils", items: ["Python", "PyTorch", "SQL", "Airflow", "Docker", "Power BI"] }],
  languages: ["Arabe (langue maternelle)", "Français (courant)", "Anglais (courant)"],
});

/** The AI's real answer for the example, kept from a test. Null for any other CV, job or option. */
export function exampleAnswer(task: string, body: object): TailorResponse | null {
  const { doc, jobDescription, level } = body as { doc?: ResumeDocument; jobDescription?: string; level?: number };
  if (task !== "improve" || level !== 5 || jobDescription !== EXAMPLE_POST) return null;
  if (JSON.stringify(doc?.experience) !== JSON.stringify(EXAMPLE_CV.experience)) return null;
  return structuredClone(answer) as unknown as TailorResponse;
}

/** Words a few made-up experiences with the real AI.  npx vite-node scripts/bench/experience.ts */
import { askGemini } from "../../src/lib/llm/gemini";
import { wordExperience } from "../../src/lib/llm/experience";
import { PEOPLE } from "./fields";

process.loadEnvFile(".env.local");
const person = (id: string) => PEOPLE.find((p) => p.id === id)!;
const HOTEL = ["Prospection", "Négociation des tarifs", "Fidélisation de la clientèle", "Organisation de séminaires"];
const SAID: [string, string, string[]][] = [
  ["ai-to-hotel", "j'ai vendu des téléphones dans la boutique de mon oncle pendant deux étés a Marrakech, je parlais aux clients et je faisais les prix", HOTEL],
  ["ai-to-hotel", "khdemt f riad dyal 3a2ila dyali, kont kanstaqbel les touristes w kan3awnhom f les réservations, 2019", HOTEL],
  ["waiter-to-calls", "parfois j'aidais à répondre au téléphone pour les réservations du restaurant", ["Réception d'appels", "Saisie des informations"]],
  ["driver-ar-to-fr", "كنت أعمل في مخزن لمدة 6 أشهر سنة 2020، أرتب السلع وأحضر الطلبات", ["Réception des marchandises", "Préparation des commandes", "Inventaires"]],
];
const answers = await Promise.all(
  SAID.map(async ([id, text, wanted]) => {
    const { doc: own, job, language } = person(id);
    const summary = id === "ai-to-hotel" ? "Présentation de solutions aux clients et collecte de leurs besoins. Titulaire d'un diplôme d'ingénieur en informatique, à la recherche d'un poste de commercial." : own.summary;
    const doc = { ...own, summary };
    return `${text}\n${JSON.stringify(await wordExperience({ text, doc, jobDescription: job, wanted, language }, [askGemini]), null, 1)}`;
  })
);
console.log(answers.join("\n\n"));

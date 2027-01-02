/** People who had more than one job, with the real AI. Three requests.  npx vite-node scripts/bench/earlier.ts */
import { askGemini } from "../../src/lib/llm/gemini";
import { readStory, type StoryArgs } from "../../src/lib/llm/story";

process.loadEnvFile(".env.local");
const BASE = { typed: false, worked: true, studies: "" };
const PEOPLE: StoryArgs[] = [
  {
    ...BASE, wanted: "Vendeuse", gender: "feminine", language: "fr", level: "Baccalauréat",
    story: "daba khdama f boutique dyal 7wayej f Fes, 3amayn", ticked: ["Accueil des clients", "Encaissement"], tickedJob: "Vendeuse",
    earlier: [
      { job: "Serveuse", ticked: ["Prise de commandes"], story: "3am f café Atlas f Agadir" },
      { job: "", ticked: [], story: "kent mecanicien f garage f Casa 6 mois, kansewweb tomobilat" },
    ],
  },
  // Only the second job has a place, and the third has no words at all.
  {
    ...BASE, wanted: "Réceptionniste", gender: "masculine", language: "fr", level: "Licence",
    story: "", ticked: ["Accueil des visiteurs"], tickedJob: "Réceptionniste",
    earlier: [
      { job: "Livreur", ticked: [], story: "glovo f Rabat mn 2021 7ta 2022, b moto dyali" },
      { job: "Vendeur", ticked: ["Mise en rayon"], story: "" },
    ],
  },
  {
    ...BASE, wanted: "بائع", gender: "masculine", language: "ar", level: "البكالوريا",
    story: "خدمت 3 سنين فمحل ديال الملابس فطنجة", ticked: ["استقبال الزبائن"], tickedJob: "بائع",
    earlier: [{ job: "عامل توصيل", ticked: [], story: "عام فشركة ديال التوصيل فمراكش، كنوصل الطلبات" }],
  },
];
const told = await Promise.all(PEOPLE.map((person) => readStory(person, [askGemini])));
console.log(JSON.stringify(told, null, 1));

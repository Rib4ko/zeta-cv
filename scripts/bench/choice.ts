/**
 * Do people pick the option that does what they want? Simulated job seekers, each with a clear goal,
 * see one version of the screen and choose. This only compares wordings. It is not a test with real people.
 *   npx vite-node scripts/bench/choice.ts [--reps=3]
 */
process.loadEnvFile(".env.local");
const reps = Number(process.argv.find((a) => a.startsWith("--reps="))?.split("=")[1] ?? 3);

/** want: the options that give this person what they asked for. */
const PEOPLE: { id: string; job: boolean; want: number[]; who: string }[] = [
  { id: "wants this job", job: true, want: [5], who: "Tu as trouvé une offre qui te plaît beaucoup et tu l'as collée. Tu veux le CV qui a le plus de chances pour cette offre." },
  { id: "afraid of lying", job: true, want: [5], who: "Tu as collé une offre. Tu veux que ton CV colle à cette offre, mais tu as très peur qu'on y mette des choses fausses et d'être piégé en entretien." },
  { id: "told CV is off-target", job: true, want: [5], who: "Un recruteur t'a dit : « votre CV ne montre pas ce qu'on demande ». Tu as collé la nouvelle offre." },
  { id: "one CV for everyone", job: true, want: [2], who: "Tu as collé une offre pour voir, mais tu enverras le même CV à une vingtaine d'entreprises différentes. Tu veux juste qu'il soit mieux écrit." },
  { id: "likes own text", job: true, want: [0], who: "Tu as collé une offre. Tu as écrit ton CV toi-même et tu y tiens. Tu veux garder tes phrases, tu as seulement peur des fautes d'orthographe." },
  { id: "written by a pro", job: false, want: [0], who: "Tu n'as pas d'offre. Un conseiller a rédigé ton CV. Tu veux seulement vérifier qu'il ne reste pas de fautes." },
  { id: "writes badly", job: false, want: [2], who: "Tu n'as pas d'offre. Tu écris comme tu parles et tu trouves que ton CV ne fait pas sérieux. Tu veux des phrases de professionnel." },
  { id: "in a hurry", job: true, want: [5], who: "Tu as collé une offre. Tu es sur ton téléphone dans le bus, tu lis à peine et tu veux postuler vite à cette offre." },
];

const screenWith = (promise: string) => (job: boolean) => `Que voulez-vous faire ?
[0] Corriger mes fautes — Garde vos mots, sans fautes et en plus court
[2] Mieux écrire mon CV — Des mots plus professionnels. Bon pour toutes vos candidatures${job ? "" : " (Conseillé, déjà coché)"}${
  job ? `\n[5] L'adapter à cette offre — ${promise} (Conseillé, déjà coché)` : ""
}
Vous verrez ce qui a changé et vous pourrez essayer une autre version.`;

const SCREENS: Record<string, (job: boolean) => string> = {
  "in the app": screenWith("Met en avant ce que cet employeur cherche, à partir de votre vraie expérience"),
};

async function choose(who: string, screen: string) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `Tu joues une personne au Maroc qui prépare son CV dans une application. Tu n'es pas à l'aise avec l'informatique et tu ne sais rien de l'application à part ce qui est écrit à l'écran. ${who}\nRéponds en JSON : {"choice": numéro entre crochets, "sure": 1 à 5, "worry": "ce qui te fait hésiter, en quelques mots, ou vide"}` }] },
      contents: [{ role: "user", parts: [{ text: `L'écran affiche :\n${screen}\n\nQue choisis-tu ?` }] }],
      generationConfig: { temperature: 1, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  return JSON.parse(data.candidates[0].content.parts.map((p: any) => p.text ?? "").join(""));
}

const table: Record<string, Record<string, string>> = {};
for (const [name, screen] of Object.entries(SCREENS)) {
  let right = 0, total = 0, sure = 0;
  const row: Record<string, string> = {};
  const worries: string[] = [];
  for (const p of PEOPLE) {
    const picks: number[] = [];
    for (let i = 0; i < reps; i++) {
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const a = await choose(p.who, screen(p.job));
          picks.push(Number(a.choice));
          sure += Number(a.sure);
          if (a.worry) worries.push(`${p.id}: ${a.worry}`);
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 15_000));
        }
      }
      await new Promise((r) => setTimeout(r, 4_200));
    }
    total += picks.length;
    right += picks.filter((x) => p.want.includes(x)).length;
    row[p.id] = picks.join(" ");
  }
  table[name] = { right: `${right}/${total}`, sure: (sure / total).toFixed(1), ...row };
  console.log(`\n${name}\n  ${worries.slice(0, 12).join("\n  ")}`);
}
console.table(table);

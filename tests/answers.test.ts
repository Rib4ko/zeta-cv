import { describe, expect, it } from "vitest";
import {
  AnswersSchema, cvFromAnswers, cvLanguage, draftCv, formsFor, isAnswered, isUnderway, jobsBefore, linesToTick, MAX_EARLIER, needsAi, nextQuestion, NO_ANSWERS,
  partOf, QUESTIONS, skillsToTap, tickedJob, tickedLines, titleFor, TRADE_IDS, type Answers, type Told,
} from "@/lib/answers";
import { cityName } from "@/lib/cities";
import { blankResume, isBlankResume } from "@/lib/edit-resume";
import { ResumeDocumentSchema } from "@/lib/schema";
import { abilitiesFor, tasksOf, WORK } from "@/lib/trade-tasks";

const HAMZA: Answers = {
  ...NO_ANSWERS,
  trade: "sales",
  form: 0,
  worked: "yes",
  story: "khdemt 3amayn f 7anout dyal tilifounat",
  level: "bac",
  studies: "lycée Moulay Idriss 2023",
  languages: [{ id: "arabic", level: null }, { id: "french", level: 1 }],
  name: " Hamza Testeur ",
  phone: "0600000000",
  city: "fes",
};
const TOLD: Told = {
  headline: "",
  summary: "Expérience de la vente dans une boutique.",
  jobs: [{ role: "Vendeur", company: "Boutique de téléphonie", location: "Fès", period: "2 ans", lines: ["Vente de téléphones"] }],
  skills: ["Vente"],
  studies: { subject: "", school: "Lycée Moulay Idriss", location: "", period: "2023", ongoing: false },
};

describe("Karim's questions", () => {
  it("goes on at the first question that still needs an answer", () => {
    expect(nextQuestion(NO_ANSWERS, "fr")).toBe(0);
    expect(nextQuestion({ ...NO_ANSWERS, trade: "sales" }, "fr")).toBe(0);
    expect(nextQuestion({ ...NO_ANSWERS, trade: "sales", form: 1 }, "fr")).toBe(1);
    expect(nextQuestion({ ...HAMZA, story: "" }, "fr")).toBe(2);
    expect(nextQuestion({ ...HAMZA, name: "" }, "fr")).toBe(5);
  });

  it("does not need a story from somebody who never worked", () => {
    expect(isAnswered("story", { ...HAMZA, worked: "no", story: "" }, "fr")).toBe(true);
    expect(isAnswered("story", { ...HAMZA, worked: "some", story: "stage" }, "fr")).toBe(false);
  });

  it("asks for the form of the title when only the CV's language has two", () => {
    const a: Answers = { ...HAMZA, form: null };
    expect(isAnswered("job", a, "en")).toBe(true);
    expect(isAnswered("contact", a, "en")).toBe(true);
    expect(isAnswered("contact", { ...a, language: "fr" }, "en")).toBe(false);
    expect(isAnswered("contact", { ...a, language: "fr", form: 1 }, "en")).toBe(true);
  });

  it("writes the CV in French for people who read Arabic, unless they choose", () => {
    expect(cvLanguage(NO_ANSWERS, "ar")).toBe("fr");
    expect(cvLanguage({ ...NO_ANSWERS, language: "ar" }, "ar")).toBe("ar");
    expect(titleFor({ ...HAMZA, form: 1 }, "ar")).toBe("بائعة");
  });

  it("is under way until there is a CV", () => {
    expect(isUnderway(NO_ANSWERS)).toBe(false);
    expect(isUnderway(HAMZA)).toBe(true);
    expect(isUnderway({ ...HAMZA, madeInto: "cv-1" })).toBe(false);
  });

  it("survives broken saves", () => {
    expect(AnswersSchema.parse({ ...HAMZA, trade: "astronaut", level: 7, languages: "x" })).toEqual({
      ...HAMZA,
      trade: null,
      level: null,
      languages: [],
    });
  });
});

describe("the lines to tick", () => {
  const TICKS: Answers = { ...HAMZA, story: "", studies: "", did: ["sales-pay", "sales-welcome"] };

  it("has enough for every job, in every language, each under its own id", () => {
    const tasks = TRADE_IDS.flatMap(tasksOf);
    expect(new Set(tasks.map((x) => x.id)).size).toBe(tasks.length);
    for (const trade of TRADE_IDS) {
      expect(tasksOf(trade).length, trade).toBe(8);
      expect(abilitiesFor(trade).length, trade).toBeGreaterThanOrEqual(5);
    }
    for (const { id, text } of [...tasks, ...TRADE_IDS.flatMap(abilitiesFor), ...TRADE_IDS.map((id) => ({ id, text: WORK[id] }))]) {
      for (const line of Object.values(text)) {
        expect(line.trim(), id).not.toBe("");
        // One line on a phone or two, and a skill of the usual length.
        expect(line.length, `${id}: ${line}`).toBeLessThanOrEqual(45);
      }
      if (!/^[A-Z][A-Za-z ]+$/.test(text.ar)) expect(text.ar, id).toMatch(/\p{Script=Arabic}/u);
    }
  });

  it("goes on the CV word for word, without the AI", () => {
    expect(isAnswered("story", TICKS, "fr")).toBe(true);
    expect(needsAi(TICKS)).toBe(false);
    const doc = cvFromAnswers(TICKS, "fr", null);
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.experience).toMatchObject([{ role: "Vendeur", bullets: ["Accueil des clients", "Encaissement"] }]);
    expect(cvFromAnswers(TICKS, "ar", null).experience[0].role).toBe("بائع");
  });

  it("gives no title to an intern or somebody who helped", () => {
    expect(tickedJob({ ...TICKS, worked: "some" }, "fr")).toBe("Vente");
    expect(tickedJob({ ...TICKS, did: [] }, "fr")).toBe("");
  });

  it("joins the job they told about when it is the same work", () => {
    const doc = cvFromAnswers({ ...TICKS, story: HAMZA.story }, "fr", {
      ...TOLD,
      jobs: [
        { ...TOLD.jobs[0], role: "Serveur", company: "Café Atlas", lines: ["Prise de commandes"], ticked: false },
        { ...TOLD.jobs[0], lines: ["Vente de téléphones", "encaissement"], ticked: true },
      ],
    });
    expect(doc.experience).toHaveLength(2);
    expect(doc.experience[0]).toMatchObject({ company: "Café Atlas", bullets: ["Prise de commandes"] });
    expect(doc.experience[1]).toMatchObject({
      company: "Boutique de téléphonie",
      bullets: ["Accueil des clients", "Encaissement", "Vente de téléphones"],
    });
  });

  it("does not say a ticked task twice", () => {
    const doc = cvFromAnswers({ ...TICKS, story: HAMZA.story }, "fr", { ...TOLD, skills: ["Accueil des clients", "Vente en magasin"] });
    expect(doc.skills[0].items).toEqual(["Vente en magasin"]);
    expect(cvFromAnswers(HAMZA, "fr", { ...TOLD, skills: ["Vente de téléphones", "Excel"] }).skills[0].items).toEqual(["Excel"]);
  });

  it("never puts a ticked task under another kind of work", () => {
    const cafe = { ...TOLD.jobs[0], role: "Serveur", company: "Café Atlas", lines: ["Prise de commandes"] };
    for (const ticked of [false, true]) {
      // Even when the AI says it is the same work.
      const doc = cvFromAnswers({ ...TICKS, story: HAMZA.story }, "fr", { ...TOLD, jobs: [{ ...cafe, ticked }] });
      expect(doc.experience).toMatchObject([
        { role: "Vendeur", company: "", bullets: ["Accueil des clients", "Encaissement"] },
        { company: "Café Atlas", bullets: ["Prise de commandes"] },
      ]);
    }
  });

  it("does not guess between two shops", () => {
    const shops = ["Marché central", "Kiosque"].map((company) => ({ ...TOLD.jobs[0], company, ticked: false }));
    const doc = cvFromAnswers({ ...TICKS, story: HAMZA.story }, "fr", { ...TOLD, jobs: shops });
    expect(doc.experience.map((x) => x.company)).toEqual(["", "Marché central", "Kiosque"]);
  });

  it("keeps their own words apart without the AI", () => {
    const doc = cvFromAnswers({ ...TICKS, story: HAMZA.story }, "fr", null);
    expect(doc.experience.map((x) => x.bullets)).toEqual([["Accueil des clients", "Encaissement"], [HAMZA.story]]);
  });

  it("forgets the ticks of a job they left, and finds them again", () => {
    const waiter: Answers = { ...TICKS, didTrade: "waiter" };
    expect(tickedLines(waiter, "fr")).toEqual([]);
    expect(isAnswered("story", waiter, "fr")).toBe(false);
    expect(tickedLines({ ...waiter, didTrade: null }, "fr")).toHaveLength(2);
    expect(titleFor({ ...waiter, did: ["waiter-orders"] }, "fr")).toBe("Vendeur");
    expect(tickedJob({ ...waiter, did: ["waiter-orders"] }, "fr")).toBe("Serveur");
  });

  it("has nothing to tick for a job that is not on the list", () => {
    expect(linesToTick({ ...TICKS, trade: "other", otherJob: "mécanicien" })).toEqual([]);
    expect(linesToTick({ ...TICKS, didTrade: "other" })).toEqual([]);
  });

  it("asks which title they had when the job they want has one for everybody", () => {
    const a: Answers = { ...TICKS, trade: "reception", form: null, didTrade: "sales" };
    expect(formsFor(a, "fr")).toEqual(["Vendeur", "Vendeuse"]);
    expect(isAnswered("story", a, "fr")).toBe(false);
    expect(isAnswered("story", { ...a, form: 1 }, "fr")).toBe(true);
    expect(isAnswered("story", { ...a, worked: "some" }, "fr")).toBe(true);
  });

  it("lists what they can do as skills when they never worked", () => {
    const a: Answers = { ...TICKS, worked: "no", did: ["can-excel", "can-change", "sales-pay"] };
    const doc = cvFromAnswers(a, "fr", null);
    expect(doc.experience).toEqual([]);
    expect(doc.skills).toEqual([{ group: "Savoir-faire", items: ["Calcul et rendu de monnaie", "Excel"] }]);
    const both = cvFromAnswers(a, "fr", { ...TOLD, jobs: [], skills: ["Excel", "Couture"] });
    expect(both.skills[0].items).toEqual(["Calcul et rendu de monnaie", "Excel", "Couture"]);
  });

  it("opens answers saved before there was anything to tick", () => {
    const { did: _did, didTrade: _didTrade, ...old } = HAMZA;
    expect(AnswersSchema.parse(old)).toEqual(HAMZA);
  });
});

describe("jobs from before", () => {
  const ticks: Answers = { ...HAMZA, story: "", studies: "", did: ["sales-pay"] };
  const waiter = { trade: "waiter" as const, did: tasksOf("waiter").slice(0, 2).map((x) => x.id), story: "" };
  const till = { trade: "till" as const, did: [tasksOf("till")[0].id], story: "" };
  const garage = { trade: "other" as const, did: [], story: "khdemt mécanicien f garage" };
  const three: Answers = { ...ticks, earlier: [waiter, till] };

  it("stand on the CV after the first one, without the AI", () => {
    expect(needsAi(three)).toBe(false);
    const doc = cvFromAnswers(three, "fr", null);
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.experience.map((e) => [e.id, e.role, e.bullets.length])).toEqual([["exp-1", "Vendeur", 1], ["exp-2", "Serveur", 2], ["exp-3", "Caissier", 1]]);
    expect(draftCv(three, "fr").experience).toEqual(doc.experience);
    expect(cvFromAnswers({ ...three, worked: "some" }, "fr", null).experience[1].role).toBe(WORK.waiter.fr);
  });

  it("need the AI when there is something to read", () => {
    const a = { ...ticks, earlier: [{ ...waiter, story: "3am f café" }, garage] };
    expect(needsAi(a)).toBe(true);
    // Without it, their own words stand on the CV.
    expect(cvFromAnswers(a, "fr", null).experience.map((e) => e.bullets.at(-1))).toEqual(["Encaissement", "3am f café", garage.story]);
    expect(draftCv(a, "fr").experience[1]).toMatchObject({ role: "Serveur", location: "3am f café" });
    const earlier = [
      { role: "x", company: "Café Atlas", location: "Agadir", period: "1 an", lines: [] },
      { role: "Mécanicien", company: "Garage", location: "", period: "", lines: ["Réparation de voitures"] },
    ];
    const doc = cvFromAnswers(a, "fr", { ...TOLD, jobs: [], earlier });
    expect(doc.experience[0]).toMatchObject({ role: "Vendeur", company: "", location: "" });
    expect(doc.experience[1]).toMatchObject({ role: "Serveur", company: "Café Atlas", period: "1 an" });
    expect(doc.experience[1].bullets).toHaveLength(2);
    expect(doc.experience[2]).toMatchObject({ role: "Mécanicien", bullets: ["Réparation de voitures"] });
  });

  it("stand the newest first once every job has a year", () => {
    const a = { ...ticks, earlier: [{ ...waiter, story: "2019" }, { ...till, story: "2023" }] };
    const job = { role: "", company: "", location: "", lines: [] };
    const told = { ...TOLD, jobs: [{ ...TOLD.jobs[0], period: "2021 - 2022" }], earlier: [{ ...job, period: "2019" }, { ...job, period: "2023" }] };
    expect(cvFromAnswers(a, "fr", told).experience.map((e) => e.role)).toEqual(["Caissier", "Vendeur", "Serveur"]);
    told.jobs[0].period = "2 ans";
    expect(cvFromAnswers(a, "fr", told).experience.map((e) => e.role)).toEqual(["Vendeur", "Serveur", "Caissier"]);
  });

  it("only count once there is something to say", () => {
    const empty = [{ trade: null, did: [], story: "" }, { trade: "driver" as const, did: [], story: "f Fes" }, { ...garage, story: "kh" }];
    expect(jobsBefore({ ...ticks, earlier: [...empty, waiter] }, "fr").map((j) => j.index)).toEqual([3]);
    expect(jobsBefore({ ...ticks, worked: "no", earlier: [waiter] }, "fr")).toEqual([]);
    expect(jobsBefore({ ...ticks, earlier: [waiter, till, waiter, till, waiter] }, "fr")).toHaveLength(MAX_EARLIER);
  });

  it("ask for the form of a title when nothing else did", () => {
    const a: Answers = { ...ticks, trade: "reception", form: null, didTrade: "reception", did: [tasksOf("reception")[0].id] };
    expect(isAnswered("story", a, "fr")).toBe(true);
    expect(formsFor({ ...a, earlier: [waiter] }, "fr")).toEqual(["Serveur", "Serveuse"]);
    expect(isAnswered("story", { ...a, earlier: [waiter] }, "fr")).toBe(false);
  });

  it("are missing from older saves, which still open", () => {
    const { earlier, ...old } = ticks;
    expect(earlier).toEqual([]);
    expect(AnswersSchema.parse(old)).toEqual(ticks);
    expect(AnswersSchema.parse({ ...ticks, earlier: [{ trade: "astronaut", did: 1 }, waiter] }).earlier).toEqual([{ trade: null, did: [], story: "" }, waiter]);
  });
});

describe("the CV while Karim is asking", () => {
  const ticks: Answers = { ...HAMZA, story: "", did: ["sales-advise", "sales-pay"] };

  it("starts as a blank CV, with a place for everything that is still to come", () => {
    const draft = draftCv(NO_ANSWERS, "fr");
    expect(isBlankResume(draft)).toBe(true);
    for (const key of ["experience", "education", "languages"] as const) expect(draft[key], key).toHaveLength(1);
    expect(ResumeDocumentSchema.safeParse(draft).success).toBe(true);
  });

  it("gets a line for every answer", () => {
    const draft = draftCv(ticks, "fr");
    expect(draft.basics).toMatchObject({ name: "Hamza Testeur", headline: "Vendeur", location: "Fès" });
    expect(draft.experience).toHaveLength(1);
    expect(draft.experience[0]).toMatchObject({ role: "Vendeur", bullets: ["Conseil aux clients", "Encaissement"] });
    expect(draft.education[0].degree).toBe("Baccalauréat");
    expect(draft.languages).toEqual(["Arabe", "Français (bon niveau)"]);
  });

  it("is the finished CV when there is nothing for the AI to read", () => {
    const a: Answers = { ...ticks, studies: "" };
    const { experience, education, languages, basics, summary } = cvFromAnswers(a, "fr", null);
    expect(needsAi(a)).toBe(false);
    expect(draftCv(a, "fr")).toMatchObject({ experience, education, languages, basics, summary });
  });

  it("shows their own words as they typed them, in the job they ticked", () => {
    expect(draftCv({ ...ticks, story: "3amayn f 7anout f Fes" }, "fr").experience).toMatchObject([
      { role: "Vendeur", location: "3amayn f 7anout f Fes", bullets: ["Conseil aux clients", "Encaissement"] },
    ]);
    expect(draftCv(HAMZA, "fr").experience).toMatchObject([{ role: "", bullets: [HAMZA.story] }]);
  });

  it("never gives a job to somebody who has not worked", () => {
    const draft = draftCv({ ...HAMZA, worked: "no", did: ["can-excel"], story: "kankheyyet" }, "fr");
    expect(draft.experience).toEqual([]);
    expect(draft.skills).toEqual([{ group: "Savoir-faire", items: ["Excel", "kankheyyet"] }]);
  });

  it("marks the part each question fills in", () => {
    expect(QUESTIONS.map((q) => partOf(q, HAMZA))).toEqual(["headline", "experience", "experience", "education", "languages", "contact"]);
    expect(partOf("story", { ...HAMZA, worked: "no" })).toBe("skills");
  });
});

describe("skills to tap on the finished CV", () => {
  const cv = (headline: string, role = "") => {
    const blank = blankResume("fr");
    return { ...blank, basics: { ...blank.basics, headline }, experience: [{ ...blank.experience[0], role }] };
  };
  it("go with the job they want, or else the one they had", () => {
    expect(skillsToTap(cv("Livreuse"))).toEqual(abilitiesFor("delivery"));
    expect(skillsToTap(cv("Mécanicien auto", "Chauffeur"))).toEqual(abilitiesFor("driver"));
  });
  it("are useful anywhere for a job we do not know", () => {
    expect(skillsToTap(cv("Mécanicien auto")).map((s) => s.text.fr)).toContain("Excel");
  });
});

describe("the CV from the answers", () => {
  it("keeps what they typed and adds what the AI understood", () => {
    const doc = cvFromAnswers(HAMZA, "fr", TOLD);
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.basics).toMatchObject({ name: "Hamza Testeur", headline: "Vendeur", location: "Fès", phone: "0600000000" });
    expect(doc.experience[0]).toMatchObject({ role: "Vendeur", period: "2 ans", bullets: ["Vente de téléphones"] });
    expect(doc.education[0]).toMatchObject({ degree: "Baccalauréat", school: "Lycée Moulay Idriss" });
    expect(doc.languages).toEqual(["Arabe", "Français (bon niveau)"]);
  });

  it("loses nothing without the AI", () => {
    const doc = cvFromAnswers(HAMZA, "fr", null);
    expect(ResumeDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.experience[0].bullets).toEqual([HAMZA.story]);
    expect(doc.education[0].details).toBe(HAMZA.studies);
    expect(doc.summary).toBe("À la recherche d’un poste de vendeur.");
  });

  it("never adds a job to somebody who has none", () => {
    const doc = cvFromAnswers({ ...HAMZA, worked: "no", story: "", studies: "" }, "fr", null);
    expect(doc.experience).toEqual([]);
    expect(doc.education[0]).toMatchObject({ degree: "Baccalauréat", details: "" });
  });

  it("starts the goal the way French does", () => {
    expect(cvFromAnswers({ ...HAMZA, trade: "office" }, "fr", null).summary).toBe("À la recherche d’un poste d’assistant administratif.");
  });

  it("knows the towns", () => {
    expect(["fes", "CASA", "laayoune", "zagora"].map(cityName)).toEqual(["Fès", "Casablanca", "Laâyoune", "Zagora"]);
  });
});

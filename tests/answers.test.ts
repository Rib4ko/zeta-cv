import { describe, expect, it } from "vitest";
import { AnswersSchema, cvFromAnswers, cvLanguage, isAnswered, isUnderway, nextQuestion, NO_ANSWERS, titleFor, type Answers, type Told } from "@/lib/answers";
import { cityName } from "@/lib/cities";
import { ResumeDocumentSchema } from "@/lib/schema";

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

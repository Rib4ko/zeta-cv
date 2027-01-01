import { describe, expect, it, vi } from "vitest";
import { adviceFor, fixKey, isNickname, isVague, toImprove } from "@/lib/advice";
import { cvFromAnswers, NO_ANSWERS, TRADE_IDS } from "@/lib/answers";
import { tasksOf } from "@/lib/trade-tasks";
import { hasHole, isCutShort, plainWords, wordsFromPost } from "@/lib/claim-check";
import { corrected, fixTypos, saysWhyLeft, withoutFiller, withoutHarm, withoutState } from "@/lib/clean-cv";
import { blankResume } from "@/lib/edit-resume";
import { improveCv, type ImproveArgs } from "@/lib/llm/improve";
import type { LlmRequest } from "@/lib/llm/types";
import { putBack } from "@/lib/offer-edits";
import { formatPeriod, yearsOfWork } from "@/lib/periods";
import type { ResumeDocument } from "@/lib/schema";
import { apart, assumed, once, spelled } from "@/lib/skill-names";
import { ownText } from "@/lib/versions";

const TODAY = new Date(2026, 11, 31);
const job = (id: string, role: string, period: string, bullets: string[]) => ({ id, role, company: `${role} Co`, location: "", period, bullets });

/** A made-up person with a CV that does everything wrong. */
const kevin: ResumeDocument = {
  ...blankResume("en"),
  basics: { ...blankResume("en").basics, name: "Kevin Sample", headline: "Full stack enginer", email: "xx_kevin_gamer_xx@example.com", links: [] },
  experience: [
    job("exp-1", "Full Stack Developer", "2022 - now", ["Work on the website", "Made some API's in Node", "Fix bugs alot"]),
    job("exp-2", "Web Developer", "03/2020 to Dec 2022", ["worked on websites with React", "Left because of disagreements with management"]),
    job("exp-3", "IT Helper", "2017-2018", ["helped customers with there computers"]),
  ],
  projects: [
    { id: "proj-1", name: "Todo App", meta: "", description: "React app for tasks. Not finished" },
    { id: "proj-2", name: "Portfolio", meta: "", description: "my personal website (currently down)" },
  ],
  education: [{ id: "edu-1", degree: "Graduated 2017", school: "Sample High School", location: "", period: "", details: "" }],
  skills: [{ group: "", items: ["Javascript", "Java script", "React", "ReactJS", "Node", "Leadership", "Email", "Typing"] }],
  languages: [],
};

describe("dates", () => {
  it.each([
    ["2022 - now", "en", "2022 – Present"],
    ["03/2020 to Dec 2022", "en", "Mar 2020 – Dec 2022"],
    ["2017-2018", "en", "2017 – 2018"],
    ["Since 2021", "en", "2021 – Present"],
    ["juillet 2023 - Septembre 2023", "fr", "Juil. 2023 – Sept. 2023"],
    ["Depuis mars 2024", "fr", "Mars 2024 – Présent"],
    ["2020 à ce jour", "fr", "2020 – Présent"],
    ["de 2019 à 2021", "fr", "2019 – 2021"],
    ["نونبر 2022 - الآن", "ar", "نونبر 2022 – الآن"],
    ["من 2020 إلى 2022", "ar", "2020 – 2022"],
    ["2021", "fr", "2021"],
  ] as const)("writes %s in one style", (typed, language, written) => {
    expect(formatPeriod(typed, language)).toBe(written);
    expect(formatPeriod(written, language)).toBe(written);
  });

  it.each(["Étés 2021 et 2022", "2 étés", "Été 2022", "03/04/2020", "2019-20", "13/2020", "٢٠٢٢ - الآن", "", "2 ans"])("leaves %s as typed", (typed) => {
    expect(formatPeriod(typed, "fr")).toBe(typed);
  });

  it("never counts too many years", () => {
    expect(yearsOfWork(["2022 - now", "03/2020 to Dec 2022", "2017-2018"], TODAY)).toBe(6);
    expect(yearsOfWork(["2023 - 2024"], TODAY)).toBe(0);
    expect(yearsOfWork(["Jan 2020 - Dec 2021", "Jan 2020 - Dec 2021"], TODAY)).toBe(2);
    expect(yearsOfWork(["two summers"], TODAY)).toBe(0);
  });
});

describe("what works against somebody", () => {
  it.each([
    "Left because of disagreements with management", "Resigned in 2020", "was fired", "Reason for leaving: low pay",
    "J'ai quitté à cause du salaire", "Départ suite à un conflit", "Licencié pour raisons économiques", "تركت العمل بسبب الراتب",
  ])("finds why they left: %s", (line) => expect(saysWhyLeft(line)).toBe(true));

  it.each([
    "Managed staff who left because of illness", "Gestion des démissions et des licenciements", "Licencié en droit", "Départ des camions et suivi des livraisons",
    "Led a team of 4", "Handled leave requests", "Virement des salaires",
  ])("keeps ordinary work: %s", (line) => expect(saysWhyLeft(line)).toBe(false));

  it.each([
    ["React app for tasks. Not finished", "React app for tasks", "Not finished"],
    ["my personal website (currently down)", "my personal website", "currently down"],
    ["Site vitrine, pas encore terminé", "Site vitrine", "pas encore terminé"],
    ["Not finished", "", "Not finished"],
  ])("splits %s", (typed, text, state) => expect(withoutState(typed)).toEqual({ text, state }));

  it.each(["Tracks what is not finished", "A tool that finds broken links, down to the page", "Built with Node.js and React."])("keeps %s", (typed) =>
    expect(withoutState(typed)).toEqual({ text: typed, state: "" })
  );

  it("puts all of it back", () => {
    const { doc, hidden } = withoutHarm(kevin);
    expect(hidden.map((h) => h.text)).toEqual(["Left because of disagreements with management", "Not finished", "currently down"]);
    const back = hidden.reduce((d, part) => putBack(d, part), doc);
    expect(back.experience).toEqual(kevin.experience);
    expect(back.projects.map((p) => p.description)).toEqual(["React app for tasks. Not finished", "my personal website. currently down"]);
    expect(hidden.reduce((d, part) => putBack(d, part), back)).toEqual(back);
  });
});

describe("small corrections", () => {
  it.each([
    ["Fix bugs alot", "Fix bugs a lot"],
    ["Made some API's in Node", "Made some APIs in Node"],
    ["Wrote the API's documentation", "Wrote the API's documentation"],
    ["allotment", "allotment"],
  ])("%s", (typed, written) => expect(fixTypos(typed)).toBe(written));

  it.each([
    ["Do frontend and backend stuff", "Do frontend and backend work"],
    ["cleaning, shelves and stuff like that", "cleaning, shelves"],
    ["ménage et des trucs comme ça", "ménage"],
    ["Sold phones and other things", "Sold phones"],
    ["Tri des choses fragiles", "Tri des choses fragiles"],
  ])("drops the empty word in %s", (typed, written) => expect(withoutFiller(typed)).toBe(written));

  it("tells what changed in the words the person typed", async () => {
    const doc = { ...kevin, experience: [job("exp-1", "Developer", "2022 - now", ["Do frontend stuff alot"])] };
    const rewrite = { headline: "Developer", summary: "", lines: [{ from: ["L1"], text: "Develop the frontend" }], skills: [] };
    const result = await improveCv({ doc, jobDescription: "", language: "en", level: 2 }, [
      async ({ schema }) => ({ model: "fake", text: JSON.stringify(schema.name === "rewrite" ? rewrite : { lines: [] }) }),
    ]);
    if ("error" in result) throw new Error(result.error);
    expect(result.document.aiChanges.find((c) => c.section === "experience")).toMatchObject({ original: "Do frontend stuff alot", revised: "Develop the frontend" });
  });

  it("knows everyday words from those of a trade", () => {
    for (const line of ["Make some APIs in Node", "Do frontend and backend work", "Fix bugs a lot", "Accueil de beaucoup de clients"]) expect(plainWords(line), line).toHaveLength(1);
    for (const line of ["Develop APIs in Node", "Document the code", "Make-up for weddings", "Accueil des clients", "Getting started guides"]) expect(plainWords(line), line).toEqual([]);
  });

  it("notices a sentence with a hole in it", () => {
    for (const text of ["Holds a in computer networks.", "Aide comptable avec une et des factures.", "Developer with and SQL.", "Works with React and."]) expect(hasHole(text), text).toBe(true);
    for (const text of ["Holds a diploma in computer networks and is looking for a post.", "Titulaire d'une licence en gestion, à la recherche d'un poste.", "The in-house tool, a to-do list", "Receptionist managing check-in and check-out.", "Accueil des clients et de leurs familles", "حاصل على دبلوم ويبحث عن منصب"]) expect(hasHole(text), text).toBe(false);
  });

  it("notices an English phrase that lost its main word", () => {
    const written = "Solving connection issues and installing operating systems on computers, with a support tool.";
    expect(isCutShort(written, "Solving connection issues and installing operating on computers, with a support tool.", ["systems"])).toBe(true);
    expect(isCutShort(written, "Solving connection and installing operating systems on computers.", ["issues"])).toBe(true);
    expect(isCutShort(written, "Solving connection issues and installing Windows on computers, with a support tool.", ["systems"])).toBe(false);
    expect(isCutShort(written, "Solving connection issues and installing operating systems on computers, with a tool.", ["support"])).toBe(false);
    expect(isCutShort("Answering customers by phone and email", "Answering customers by email", ["phone"])).toBe(false);
  });

  it("knows that somebody with studies holds a diploma", () => {
    const post = "Diploma in computer networks required";
    expect(wordsFromPost("Holds a diploma in networks", post, "EDUCATION\nDegree: Technicien en réseaux, networks")).toEqual([]);
    expect(wordsFromPost("Holds a diploma in networks", post, "Role: Seller of networks")).toEqual(["diploma"]);
  });

  it("lets a developer build features, and nobody else", () => {
    const post = "Build and maintain web features and databases";
    expect(wordsFromPost("Building features, maintaining databases", post, "Work on the website")).toEqual(["maintaining", "databases"]);
    expect(wordsFromPost("Building features", post, "Clean the rooms")).toEqual(["building", "features"]);
  });

  it("names the diploma only when it is sure", () => {
    const degreeOf = (degree: string, school: string, language: "en" | "fr" = "en") =>
      corrected({ ...kevin, language, education: [{ ...kevin.education[0], degree, school }] }).education[0];
    expect(degreeOf("Graduated 2017", "Sample High School")).toMatchObject({ degree: "High school diploma", period: "2017" });
    expect(degreeOf("Graduated", "Sample University")).toMatchObject({ degree: "" });
    expect(degreeOf("Diplômé 2017", "Lycée Test", "fr")).toMatchObject({ degree: "", period: "2017" });
    expect(degreeOf("Graduate Diploma in Law", "Sample University")).toMatchObject({ degree: "Graduate Diploma in Law" });
  });
});

describe("skills", () => {
  it("lists each one once, spelled right, with qualities apart", () => {
    const items = ["Javascript", "Java script", "React", "ReactJS", "Node", "Leadership", "Java"].map(spelled);
    expect(apart(once([{ group: "Technical", items }]), "en")).toEqual([
      { group: "Technical", items: ["JavaScript", "React", "Node.js", "Java"] },
      { group: "Personal skills", items: ["Leadership"] },
    ]);
  });

  it("uses a group of qualities that is there already, and never splits one", () => {
    const groups = [{ group: "Outils", items: ["Excel", "Rigueur"] }, { group: "Atouts", items: ["Autonomie"] }];
    expect(apart(groups, "fr")).toEqual([{ group: "Outils", items: ["Excel"] }, { group: "Atouts", items: ["Autonomie", "Rigueur"] }]);
    expect(apart([groups[1]], "fr")).toEqual([groups[1]]);
  });

  it("drops email and typing for somebody who programs, and for nobody else", () => {
    const of = (...items: string[]) => [{ group: "", items }];
    expect(assumed(of("React", "SQL", "Git", "Email", "Typing"), "")).toEqual(["Email", "Typing"]);
    expect(assumed(of("React", "SQL", "Git", "Email", "Typing"), "Fast typing needed")).toEqual(["Email"]);
    expect(assumed(of("Word", "Excel", "Email", "Internet"), "")).toEqual([]);
  });
});

describe("advice", () => {
  const kinds = (doc: ResumeDocument) => adviceFor(doc, TODAY).map((a) => a.kind);
  const dated = (...periods: string[]) => ({ ...kevin, basics: { ...kevin.basics, email: "" }, education: [], experience: periods.map((p, i) => job(`exp-${i}`, "Seller", p, ["Sold phones to 20 customers"])) });

  it("names what an employer would ask Kevin", () => {
    expect(adviceFor(kevin, TODAY)).toEqual([
      { kind: "whyLeft", index: 1, line: "Left because of disagreements with management" },
      { kind: "overlap", index: 0, jobs: ["Full Stack Developer", "Web Developer"], year: 2022 },
      { kind: "gap", from: 2018, to: 2020 },
      { kind: "email" },
      { kind: "diploma", index: 0, school: "Sample High School" },
      { kind: "vague", index: 0, line: "Work on the website" },
    ]);
  });

  it.each([
    ["an ordinary change of job", ["2022 - now", "2020 - 2022"]],
    ["a change within one month", ["Dec 2022 - now", "2020 - Dec 2022"]],
    ["a short break", ["Jun 2022 - now", "2020 - Jan 2022"]],
    ["a date it can't read", ["2022 - now", "two summers", "2010 - 2012"]],
  ])("says nothing about %s", (_, periods) => expect(kinds(dated(...periods))).toEqual([]));

  it("does not take studies for a gap", () => {
    const doc = dated("2022 - now", "2015 - 2017");
    expect(kinds(doc)).toEqual(["gap"]);
    expect(kinds({ ...doc, education: [{ id: "e", degree: "Licence", school: "", location: "", period: "2018 - 2021", details: "" }] })).toEqual([]);
  });

  it("knows a nickname from a name", () => {
    for (const email of ["xx_kevin_gamer_xx@example.com", "cool.simo@example.com", "princesse.princess@example.com"]) expect(isNickname(email), email).toBe(true);
    for (const email of ["kevin.sample@example.com", "mohamed.alami92@example.com", "e.kingsley@example.com", "starling@example.com", ""]) expect(isNickname(email), email).toBe(false);
  });

  it("asks for more only when a line says nothing", () => {
    for (const line of ["Work on the website", "Attended meetings", "Do frontend and backend stuff", "Diverses tâches"]) expect(isVague(line), line).toBe(true);
    for (const line of ["Accueil des clients", "Fix bugs", "Vente", "Handled 12 projects", "Sold phones", "استقبال الزبائن"]) expect(isVague(line), line).toBe(false);
  });
});

describe("things to improve on the finished CV", () => {
  const ticked = cvFromAnswers(
    { ...NO_ANSWERS, trade: "sales", form: 1, worked: "yes", did: ["sales-pay"], name: "Salma Testeur", level: "bac" },
    "fr",
    null
  );
  const full: ResumeDocument = {
    ...ticked,
    basics: { ...ticked.basics, phone: "0600000000", email: "salma.testeur@example.com", location: "Fès" },
    experience: [{ ...ticked.experience[0], company: "Boutique Exemple", period: "2022 – 2024" }],
    skills: [{ group: "", items: ["Excel"] }],
  };
  const kinds = (doc: ResumeDocument) => toImprove(doc, TODAY).map((f) => f.kind);

  it("puts what an employer needs first", () => {
    expect(kinds(ticked)).toEqual(["phone", "job", "address", "skills", "town"]);
    expect(kinds({ ...kevin, basics: { ...kevin.basics, phone: "" } }).slice(0, 2)).toEqual(["phone", "whyLeft"]);
    expect(kinds(full)).toEqual([]);
  });

  it("asks only for the parts a job lacks", () => {
    const lacks = (change: object) => {
      const fix = toImprove({ ...full, experience: [{ ...full.experience[0], ...change }] }, TODAY)[0];
      return fix?.kind === "job" ? fix.lacks : fix?.kind;
    };
    expect(lacks({ company: "", period: "" })).toEqual(["company", "location", "period"]);
    expect(lacks({ period: "" })).toEqual(["period"]);
    expect(lacks({ role: "" })).toEqual(["role"]);
    // A town says where it was, and a length of time says when.
    expect(lacks({ company: "", location: "Fès", period: "2 ans" })).toBeUndefined();
    expect(lacks({ bullets: [] })).toBe("tasks");
  });

  it("says nothing about an empty job", () => {
    const empty = { id: "exp-9", role: "", company: "", location: "", period: "", bullets: [""] };
    expect(kinds({ ...full, experience: [...full.experience, empty] })).toEqual([]);
  });

  it("remembers a point by what it is about", () => {
    const at = (doc: ResumeDocument) => toImprove(doc, TODAY).filter((f) => f.kind === "job").map(fixKey);
    const other = { ...full.experience[0], id: "exp-9" };
    const undated = { ...full.experience[0], period: "" };
    expect(at({ ...full, experience: [undated] })).toEqual(["job:exp-1"]);
    expect(at({ ...full, experience: [other, undated] })).toEqual(["job:exp-1"]);
    const all = toImprove(kevin, TODAY).map(fixKey);
    expect(new Set(all).size).toBe(all.length);
  });

  it("finds none of our own lines too vague", () => {
    for (const { id, text } of TRADE_IDS.flatMap(tasksOf)) for (const line of Object.values(text)) expect(isVague(line), `${id}: ${line}`).toBe(false);
  });
});

describe("improving a weak CV", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const post = "Full Stack Engineer: React, TypeScript, Node.js, REST APIs. 3+ years of experience.";
  const match = { matches: [], gaps: ["TypeScript"], title: "Full Stack Engineer", sector: "IT, software and data", jobs: ["J1", "J2", "J3"].map((id) => ({ id, sector: "IT, software and data" })) };
  const lines = [["L1", "Work on the website"], ["L2", "Develop APIs using Node"], ["L3", "Fix bugs alot"], ["L4", "Developed websites with React"], ["L5", "Helped customers with their computers"], ["L6", "React app for tasks"], ["L7", "Personal website"]];
  const goal = "Holds a high school diploma and is looking for a post as a Full Stack Engineer.";
  const looking = "Looking for a post as a Full Stack Engineer.";
  const summary = `Full Stack Developer at Full Stack Developer Co, working with React. ${goal}`;
  const rewrite = { headline: "Full Stack Engineer", summary, lines: lines.map(([id, text]) => ({ from: [id], text })), skills: [{ group: "Technical", items: ["React", "Node", "Javascript", "Leadership"] }] };
  async function run(change: object = {}, args: Partial<ImproveArgs> = {}, compared: object = match) {
    const asked: LlmRequest[] = [];
    const answers: Record<string, unknown> = { match: compared, rewrite: { ...rewrite, ...change } };
    const result = await improveCv({ doc: kevin, jobDescription: post, language: "en", level: 5, today: TODAY, ...args }, [
      async (request) => {
        asked.push(request);
        const answer = answers[request.schema.name];
        return answer ? { model: "fake", text: JSON.stringify(answer) } : { model: "fake", error: "none" };
      },
    ]);
    if ("error" in result) throw new Error(result.error);
    return { ...result, asked };
  }

  it("leaves out what harms, and corrects the facts' form", async () => {
    const { document, hidden, missing } = await run();
    expect(document.experience.map((e) => [e.period, ...e.bullets])).toEqual([
      ["2022 – Present", "Work on the website", "Develop APIs using Node", "Fix bugs a lot"],
      ["Mar 2020 – Dec 2022", "Developed websites with React"],
      ["2017 – 2018", "Helped customers with their computers"],
    ]);
    expect(document.projects.map((p) => p.description)).toEqual(["React app for tasks", "Personal website"]);
    expect(document.education[0]).toMatchObject({ degree: "High school diploma", period: "2017" });
    expect(document.skills).toEqual([{ group: "Technical", items: ["React", "Node.js", "JavaScript"] }, { group: "Personal skills", items: ["Leadership"] }]);
    expect(document.summary).toBe(`Full Stack Developer at Full Stack Developer Co, working with React. 6 years of experience in this field. ${looking}`);
    expect(document.aiChanges.find((c) => c.section === "summary")?.revised).toBe(document.summary);
    expect(hidden.map((h) => h.text)).toEqual(["Left because of disagreements with management", "Not finished", "currently down", "Email", "Typing"]);
    expect(missing).toEqual(["TypeScript"]);
    expect((await run({}, {}, { ...match, gaps: ["TypeScript", "Node.js"] })).missing).toEqual(["TypeScript"]);
  });

  it("never shows the AI why somebody left, or their name", async () => {
    const { asked } = await run({ summary: summary.replace("working", "with 9 years of work") });
    const writer = asked.find((r) => r.schema.name === "rewrite")!;
    expect(asked.map((r) => r.schema.name)).toContain("repair");
    expect(asked.map((r) => r.user).join()).not.toMatch(/disagreements|Not finished|Sample,|KEVIN|Kevin/);
    expect(writer.user).toContain("L4 (past tense): worked on websites");
  });

  it("allows no other number of years", async () => {
    const { document } = await run({ summary: summary.replace("working", "with 9 years of work") });
    expect(document.summary).not.toContain("9 years");
  });

  it("counts no years for another trade, or when the CV states them", async () => {
    const own = await run({}, { doc: { ...kevin, summary: "Developer with 4 years of experience." } });
    expect(own.document.summary).toBe(summary.replace(goal, looking));
    const other = { ...match, sector: "sales" };
    const { document } = await run({}, {}, other);
    expect(document.summary).not.toContain("years");
  });

  it("names the school diploma only when the employer asks for it", async () => {
    const asked = await run({}, { jobDescription: `${post} High school diploma required.` });
    expect(asked.document.summary).toContain(goal);
    const degree = goal.replace("a high school diploma", "a degree in computer science");
    expect((await run({ summary: summary.replace(goal, degree) })).document.summary).toContain(degree);
  });

  it("asks for what the AI found missing and then forgot", async () => {
    const asks = [{ job: "React", cv: "React", kind: "tool", must: true, met: false }];
    const gaps = ["TypeScript", "REST APIs", "React"];
    const { offer } = await run({}, {}, { ...match, gaps, asks });
    expect(offer?.asks.map((a) => [a.job, a.must])).toEqual([["React", true], ["TypeScript", false], ["REST APIs", false]]);
    const all = await run({}, {}, { ...match, gaps, asks: [...asks, { ...asks[0], job: "TypeScript", cv: "TypeScript" }, { ...asks[0], job: "REST APIs", cv: "REST APIs" }] });
    expect(all.offer?.asks).toHaveLength(3);
  });

  it("does not call an unfinished project built", async () => {
    const built = lines.map(([id, text]) => ({ from: [id], text: id === "L6" ? "Built a React app for tasks" : id === "L7" ? "Developed a personal website" : text }));
    const { document } = await run({ lines: built });
    expect(document.projects.map((p) => p.description)).toEqual(["React app for tasks", "Developed a personal website"]);
  });

  it("puts a tool the AI forgot with the tools", async () => {
    const skills = [{ group: "Technical", items: ["React"] }, { group: "Personal Qualities", items: ["Leadership", "Email"] }];
    const { document } = await run({ skills });
    expect(document.skills).toEqual([{ group: "Technical", items: ["React", "JavaScript", "Node.js"] }, { group: "Personal Qualities", items: ["Leadership"] }]);
  });

  it("keeps every line for somebody who only wants corrections", async () => {
    const { document, hidden } = await run({}, { level: 0 });
    expect(hidden).toEqual([]);
    expect(JSON.stringify(document)).toContain("Left because of disagreements with management");
  });

  it("starts the next version from everything the person wrote", async () => {
    const { document: after, hidden } = await run();
    expect(ownText({ before: kevin, after, hidden }, after).experience).toEqual(kevin.experience);
    const now = structuredClone(after);
    now.projects[0].name = "To-do list";
    const own = ownText({ before: kevin, after, hidden }, now);
    expect(own.projects.map((p) => p.description)).toEqual(kevin.projects.map((p) => p.description));
    expect(own.projects[0].name).toBe("To-do list");
  });
});

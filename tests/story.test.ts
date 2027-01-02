import { describe, expect, it } from "vitest";
import { readStory, type StoryArgs } from "@/lib/llm/story";
import type { LlmRequest } from "@/lib/llm/types";

const HAMZA: StoryArgs = {
  wanted: "Vendeur",
  typed: false,
  gender: "masculine",
  worked: true,
  story: "khdemt 3amayn f 7anout dyal tilifounat m3a 3ammi f Fes, kanbi3 o kan7seb la caisse",
  ticked: [],
  tickedJob: "",
  earlier: [],
  level: "Baccalauréat",
  studies: "lycée Moulay Idriss 2023",
  language: "fr",
};
const JOB = {
  said: "khdemt 3amayn f 7anout",
  role: "Vendeur",
  company: "Boutique de téléphonie",
  location: "fes",
  period: "2 ans",
  lines: [{ text: "Vente de téléphones", said: "kanbi3" }],
};
const GOOD = {
  headline: "",
  summary: "Expérience de la vente dans une boutique de téléphonie. Titulaire du baccalauréat, à la recherche d'un poste de vendeur.",
  jobs: [JOB],
  skills: [{ text: "Vente", said: "kanbi3" }],
  studies: { subject: "", school: "Lycée Moulay Idriss", location: "", period: "2023", ongoing: "" },
};
async function read(answer: object, args: Partial<StoryArgs> = {}) {
  const asked: LlmRequest[] = [];
  const result = await readStory({ ...HAMZA, ...args }, [
    async (request) => {
      asked.push(request);
      return { model: "fake", text: JSON.stringify({ ...GOOD, ...answer }) };
    },
  ]);
  if ("error" in result) throw new Error(result.error);
  return { ...result, asked };
}

describe("reading somebody's own words", () => {
  it("keeps what was said, in one request", async () => {
    const told = await read({});
    expect(told.jobs).toEqual([
      { role: "Vendeur", company: "Boutique de téléphonie", location: "Fès", period: "2 ans", lines: ["Vente de téléphones"] },
    ]);
    expect(told.summary).toBe(GOOD.summary);
    expect(told.studies).toMatchObject({ school: "Lycée Moulay Idriss", period: "2023", ongoing: false });
    expect(told.asked).toHaveLength(1);
  });

  it("throws away what has no quote", async () => {
    const told = await read({
      jobs: [
        { ...JOB, lines: [...JOB.lines, { text: "Conseil des clients", said: "kan3awen les clients" }, { text: "Gestion du stock", said: "" }] },
        { ...JOB, role: "Responsable de magasin", said: "kent chef" },
      ],
      skills: [{ text: "Vente", said: "kanbi3" }, { text: "Excel", said: "Excel" }],
    });
    expect(told.jobs).toHaveLength(1);
    expect(told.jobs[0].lines).toEqual(["Vente de téléphones"]);
    expect(told.skills).toEqual(["Vente"]);
  });

  it("does not take the 3 and the 7 of Darija for numbers", async () => {
    const told = await read({
      jobs: [{ ...JOB, lines: [{ text: "Vente de 3 téléphones", said: "kanbi3" }, { text: "Réparation de 7 appareils", said: "7anout" }] }],
    });
    expect(told.jobs[0].lines).toEqual([]);
  });

  it.each([
    ["3 snin", "khdemt 3 snin f garage", "3 ans"],
    ["3amayn", "khdemt 3amayn f garage", "2 ans"],
    ["3am", "khdemt 3am f garage", "1 an"],
    ["2 amayn", "khdemt 3amayn f garage", "2 ans"],
    ["3 ans", "khdemt 3am f garage", "1 an"],
    ["3 ans", "khdemt 3amayn f garage", "2 ans"],
    ["3 ans", "khdemt tlata d snin f garage", "3 ans"],
    ["trois ans", "khdemt 3 snin f garage", "3 ans"],
    ["5 ans", "khdemt khamsa d snin f garage", "5 ans"],
    ["1 an", "j'ai travaillé un an dans un garage", "1 an"],
    ["2 mois", "j'ai travaillé deux mois dans un garage", "2 mois"],
    ["5 ans", "khdemt 3am f garage", ""],
    ["4 ans", "khdemt chi snin f garage", ""],
    ["6 mois", "khdemt 6 mois f garage", "6 mois"],
    ["6 mois 2024", "khdemt 6 mois f garage 2024", "2024 (6 mois)"],
    ["5 ans", "khdemt f garage", ""],
    ["2019 - 2021", "khdemt f garage", ""],
    ["2019 - 2021", "khdemt f garage 2019 7ta 2021", "2019 - 2021"],
    ["mn 2019 7ta 2021", "khdemt f garage mn 2019 7ta 2021", "2019 - 2021"],
    ["2019 حتى 2021", "khdemt f garage 2019 حتى 2021", "2019 - 2021"],
  ])("writes %s from “%s” as “%s”", async (period, story, expected) => {
    const told = await read({ jobs: [{ ...JOB, said: "garage", period, lines: [] }], summary: "" }, { story });
    expect(told.jobs[0].period).toBe(expected);
  });

  it("drops qualities nobody spoke of, and jobs somebody never had", async () => {
    const summary = "Jeune vendeur motivé et dynamique. À la recherche d'un poste de vendeur.";
    expect((await read({ summary })).summary).toBe("À la recherche d'un poste de vendeur.");
    const claim = "Vendeur avec une expérience en magasin. À la recherche d'un poste de vendeur.";
    const none = await read({ jobs: [], skills: [], summary: claim }, { worked: false, story: "" });
    expect(none.summary).toBe("À la recherche d'un poste de vendeur.");
  });

  it("does not turn talking with people into serving customers", async () => {
    const skills = [{ text: "Communication avec les clients", said: "kanhder mzyan" }, { text: "Canva", said: "canva" }];
    const story = "kanhder mzyan m3a nass o kan3ref canva";
    expect((await read({ jobs: [], skills }, { worked: false, story })).skills).toEqual(["Canva"]);
  });

  it("does not let anybody hold a level", async () => {
    const summary = "Titulaire du niveau baccalauréat, à la recherche d'un poste de vendeur.";
    expect((await read({ summary }, { level: "Niveau baccalauréat" })).summary).toBe("Niveau baccalauréat, à la recherche d'un poste de vendeur.");
  });

  it("does not move the school's town to the job", async () => {
    const told = await read(
      { jobs: [{ ...JOB, location: "Agadir" }], studies: { ...GOOD.studies, location: "Agadir" } },
      { story: "khdemt 3amayn f 7anout, kanbi3", studies: "OFPPT Agadir 2023" }
    );
    expect(told.jobs[0].location).toBe("");
    expect(told.studies.location).toBe("Agadir");
  });

  it("leaves no Darija in the name of a workplace", async () => {
    const at = async (company: string) => (await read({ jobs: [{ ...JOB, company }] })).jobs[0].company;
    for (const darija of ["Magasin dyal sbabet", "7anout", "Boutique d l7wayj", "شركة ديال التأمين"]) expect(await at(darija), darija).toBe("");
    for (const good of ["Boutique de chaussures", "Café Atlas", "Del Arte", "Dialna", "شركة تأمين"]) expect(await at(good), good).toBe(good);
  });

  it("knows which job they ticked tasks for, and only one", async () => {
    const shop = { ...JOB, role: "Vendeuse", ticked: true };
    const ticks = { ticked: ["Encaissement"], tickedJob: "Vendeuse" };
    const jobs = [shop, { ...shop, role: "Serveuse" }];
    expect((await read({ jobs }, ticks)).jobs.map((j) => j.ticked)).toEqual([true, false]);
    // Nothing was ticked, so the AI has nothing to compare with.
    expect((await read({ jobs })).jobs.map((j) => j.ticked)).toEqual([undefined, undefined]);
  });

  it("lets the summary speak of what they ticked, and of nothing more", async () => {
    const summary = "Expérience de la vente, avec réception de la marchandise et inventaire du stock. À la recherche d'un poste de vendeur.";
    const ticks = { ticked: ["Réception de la marchandise", "Inventaire du stock"], tickedJob: "Vendeur" };
    const args = { story: "", studies: "OFPPT Fes" };
    expect((await read({ jobs: [], skills: [], summary }, { ...args, ...ticks })).summary).toBe(summary);
    expect((await read({ jobs: [], skills: [], summary }, { ...args, worked: false })).summary).toBe("À la recherche d'un poste de vendeur.");
  });

  it("accepts a story that names no job when they ticked one", async () => {
    const told = await read({ jobs: [] }, { story: "3amayn f Fes", ticked: ["Encaissement"], tickedJob: "Vendeur" });
    expect(told.jobs).toEqual([]);
    expect(told.asked).toHaveLength(1);
  });

  it("asks about the ticks only when there are some", async () => {
    const plain = (await read({})).asked[0];
    expect(JSON.stringify(plain)).not.toMatch(/ticked/i);
    const asked = (await read({}, { ticked: ["Encaissement"], tickedJob: "Vendeur" })).asked[0];
    expect(asked.user).toContain("Encaissement");
  });

  describe("jobs from before", () => {
    const CAFE = { job: "Serveur", ticked: ["Prise de commandes"], story: "3am f café Atlas f Agadir" };
    const GARAGE = { job: "", ticked: [], story: "khdemt mécanicien f garage f Casa, kansewweb tomobilat" };
    const cafe = { number: 1, said: "3am f café Atlas", role: "Serveur", company: "Café Atlas", location: "Agadir", period: "1 an", lines: [] };
    const garage = {
      number: 2, said: "khdemt mécanicien", role: "Mécanicien", company: "Garage automobile", location: "Casablanca", period: "",
      lines: [{ text: "Réparation de voitures", said: "kansewweb tomobilat" }],
    };

    it("are each read from their own words, in the same request", async () => {
      const told = await read({ earlier: [garage, cafe] }, { earlier: [CAFE, GARAGE] });
      expect(told.asked).toHaveLength(1);
      expect(told.earlier).toEqual([
        { role: "Serveur", company: "Café Atlas", location: "Agadir", period: "1 an", lines: [] },
        { role: "Mécanicien", company: "Garage automobile", location: "Casablanca", period: "", lines: ["Réparation de voitures"] },
      ]);
      expect(told.jobs).toHaveLength(1);
      expect(told.asked[0].user).toContain("EARLIER 2");
    });

    it("get nothing that was said about another job", async () => {
      const mixed = {
        ...cafe, location: "Casablanca", period: "3 ans",
        lines: [{ text: "Réparation de voitures", said: "kansewweb tomobilat" }, { text: "Vente de téléphones", said: "kanbi3" }],
      };
      const told = await read(
        { jobs: [{ ...JOB, location: "Agadir", lines: [...JOB.lines, { text: "Service au café", said: "café Atlas" }] }], earlier: [mixed, garage] },
        { earlier: [CAFE, GARAGE], story: "khdemt 3amayn f 7anout dyal tilifounat, kanbi3" }
      );
      expect(told.earlier?.[0]).toMatchObject({ location: "", period: "1 an", lines: [] });
      expect(told.jobs[0]).toMatchObject({ location: "", lines: ["Vente de téléphones"] });
    });

    it("with ticks alone need no entry, and one in their own words does", async () => {
      const told = await read({}, { earlier: [{ ...CAFE, story: "" }] });
      expect(told.earlier).toEqual([null]);
      await expect(read({}, { earlier: [GARAGE] })).rejects.toThrow();
      await expect(read({ earlier: [{ ...garage, number: 1, said: "kent chef" }] }, { earlier: [GARAGE] })).rejects.toThrow();
    });

    it("are not asked about when there are none", async () => {
      expect(JSON.stringify((await read({})).asked[0])).not.toMatch(/earlier/i);
    });
  });

  it("only says they still study when they said so", async () => {
    const studies = { ...GOOD.studies, ongoing: "2023" };
    expect((await read({ studies })).studies.ongoing).toBe(false);
    const now = { ...GOOD.studies, ongoing: "je suis en 2ème année" };
    expect((await read({ studies: now }, { studies: "je suis en 2ème année à l'OFPPT" })).studies.ongoing).toBe(true);
  });

  it("refuses an answer in the wrong language or without the job they told about", async () => {
    await expect(read({ summary: "تجربة في البيع بمحل للهواتف في مدينة فاس" })).rejects.toThrow();
    await expect(read({ jobs: [] })).rejects.toThrow();
  });

  it("asks for nothing that says who they are", async () => {
    const { asked } = await read({});
    expect(asked[0].user).toContain("STORY");
    expect(asked[0].user).not.toMatch(/phone|email|name/i);
  });
});

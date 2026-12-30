import { describe, expect, it } from "vitest";
import { problemsWith, type ClaimContext } from "@/lib/claim-check";
import { blankResume } from "@/lib/edit-resume";
import { improveCv } from "@/lib/llm/improve";
import type { LlmRequest } from "@/lib/llm/types";
import type { ResumeDocument } from "@/lib/schema";

/** Somebody who never had a job. */
const NADIA: ResumeDocument = {
  ...blankResume("fr"),
  basics: { name: "Nadia Testeuse", headline: "Caissière", location: "Casablanca", phone: "", email: "", links: [] },
  education: [{ id: "edu-1", degree: "Baccalauréat", school: "Lycée Al Khansaa", location: "", period: "2025", details: "" }],
  languages: ["Arabe", "Français"],
};
const context: ClaimContext = { source: "Caissière Baccalauréat Arabe Français", gaps: [], named: [], skills: [], noJob: true };
const claims = (text: string, more: Partial<ClaimContext> = {}) => problemsWith(text, context.source, { ...context, ...more }, "summary").length;

describe("a CV without any job", () => {
  it.each([
    "Caissière en poste, assurant l'encaissement et l'accueil des clients.",
    "Développeur web, avec une pratique de la conception de sites.",
    "Vendeuse avec une expérience en magasin.",
    "Currently working as a cashier in Casablanca.",
    "Cashier with experience in shops.",
    "تعمل في صندوق الأداء وتستقبل الزبائن.",
  ])("finds the job nobody had: %s", (text) => {
    expect(claims(text)).toBeGreaterThan(0);
    expect(claims(text, { noJob: false })).toBe(0);
  });

  it.each([
    "Titulaire du baccalauréat, parlant arabe et français. À la recherche d'un poste de caissière.",
    "Titulaire du baccalauréat, à la recherche d'une première expérience.",
    "Holds a baccalaureate and is looking for a post as a cashier.",
    "Looking for a first work experience as a cashier.",
    "حاصلة على البكالوريا وتبحث عن أول خبرة.",
  ])("accepts: %s", (text) => expect(claims(text)).toBe(0));

  it("never leaves the false job on the CV, even when the AI insists", async () => {
    const asked: LlmRequest[] = [];
    const lie = "Caissière en poste, assurant l'encaissement. Titulaire du baccalauréat.";
    const result = await improveCv({ doc: NADIA, jobDescription: "", language: "fr", level: 2 }, [
      async (request) => {
        asked.push(request);
        const repair = request.schema.name === "repair";
        return { model: "fake", text: JSON.stringify(repair ? { lines: [{ id: "summary", text: lie }] } : { headline: "Caissière", summary: lie, lines: [], skills: [] }) };
      },
    ]);
    if ("error" in result) throw new Error(result.error);
    expect(result.document.summary).toBe("");
    expect(asked[0].user).toContain("the job they want, not one they have");
    expect(asked[0].system).toContain("The CV lists NO JOB");
  });
});

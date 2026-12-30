import { describe, expect, it } from "vitest";
import { drawMoment, HEIGHT, WIDTH, type Act } from "@/components/karim/draw";
import { bandOf, HIGH, HIT, isShow, momentOf, momentWaiting, nextRise, riseLength, sayingOf } from "@/lib/karim";
import { EXAMPLE_CV, EXAMPLE_POST, exampleAnswer } from "@/lib/trial/example";

const rise = { from: 40, to: 43, at: 100 };

describe("Karim's stamp", () => {
  it("types, stamps, cheers, and then waits with his tea", () => {
    const acts: Act[] = [];
    for (let t = 100; t < 104; t += 0.05) {
      const { act } = momentOf(t, 43, rise);
      if (acts.at(-1) !== act) acts.push(act);
    }
    expect(acts).toEqual(["type", "raise", "slam", "lift", "cheer", "wait"]);
  });

  it("shows the new score only from the moment the stamp lands", () => {
    expect(momentOf(100 + HIT - 0.01, 43, rise).score).toBeNull();
    expect(momentOf(100 + HIT + 0.01, 43, rise).score).toBe(43);
  });

  it("keeps the big show for a high score or many points at once", () => {
    expect(isShow(rise)).toBe(false);
    expect(isShow({ ...rise, to: 46 })).toBe(true);
    expect(isShow({ from: HIGH - 1, to: HIGH, at: 0 })).toBe(true);
    expect(momentOf(1, HIGH, null).act).toBe("proud");
  });

  it("does not celebrate a first score that is low", () => {
    expect(isShow(nextRise(0, null, 40, null))).toBe(false);
    expect(isShow(nextRise(0, null, 80, null))).toBe(true);
  });

  it("counts fast taps in one stamp, and stamps again after it", () => {
    expect(nextRise(100.5, 43, 46, rise)).toEqual({ from: 40, to: 46, at: 100 });
    const again = nextRise(100 + HIT + 0.2, 43, 46, rise);
    expect(again.from).toBe(43);
    expect(momentOf(100 + HIT + 0.2, 46, again).act).toBe("type");
    expect(nextRise(100 + riseLength(rise) + 1, 43, 46, rise).at).toBe(100 + riseLength(rise) + 1);
  });

  it("turns from red to orange to green", () => {
    expect([0, 49, 50, 74, 75, 100].map(bandOf)).toEqual(["low", "low", "middle", "middle", "high", "high"]);
    const inks = [40, 60, 80].map((score) => new Set(drawMoment({ act: "wait", t: 1, p: 0, lines: 9, score })));
    expect(inks.map((ink) => ink.has("#d96a00"))).toEqual([false, true, false]);
    expect(inks[2].has("#15803d")).toBe(true);
  });

  it("always says the next thing to do", () => {
    const result = { score: 60, has: 5, total: 12, onlyListed: true };
    expect(sayingOf(null)).toBe("comparing");
    expect(sayingOf(result)).toBe("middle");
    expect(sayingOf({ ...result, score: 30 })).toBe("low");
    expect(sayingOf({ ...result, has: 12 })).toBe("showIt");
    expect(sayingOf({ ...result, has: 12, onlyListed: false })).toBe("middle");
    expect(sayingOf({ ...result, has: 12, score: 80 })).toBe("high");
    expect(sayingOf({ ...result, has: 0, total: 0, score: 20 })).toBe("low");
  });

  it("never fills the page while the AI still works", () => {
    expect(momentWaiting(0, 0).lines).toBe(0);
    expect(momentWaiting(0, 600)).toMatchObject({ lines: 8, score: null });
  });

  it("draws every moment without a hole in the picture", () => {
    for (const act of ["type", "raise", "slam", "lift", "cheer", "show", "wait", "proud"] as const) {
      for (const score of [null, 0, 7, 100]) {
        const picture = drawMoment({ act, t: 5, p: 0.4, lines: 9, score });
        expect(picture).toHaveLength(WIDTH * HEIGHT);
        expect(picture.every((c) => /^#[0-9a-f]{6}$/.test(c ?? "")), act).toBe(true);
      }
    }
  });
});

describe("the example on the test page", () => {
  const body = { doc: EXAMPLE_CV, jobDescription: EXAMPLE_POST, level: 5 };
  it("has an answer only for its own CV, job and option", () => {
    expect(exampleAnswer("improve", body)).toMatchObject({ document: { basics: { name: EXAMPLE_CV.basics.name } } });
    expect(exampleAnswer("improve", { ...body, level: 2 })).toBeNull();
    expect(exampleAnswer("improve", { ...body, jobDescription: "Autre" })).toBeNull();
    expect(exampleAnswer("experience", body)).toBeNull();
  });
});

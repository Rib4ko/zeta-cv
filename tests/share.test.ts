import { afterEach, describe, expect, it, vi } from "vitest";
import { canSharePdf, shareFile } from "@/lib/share";

afterEach(() => vi.unstubAllGlobals());
const pdf = new File(["x"], "cv.pdf", { type: "application/pdf" });

describe("sharing the PDF", () => {
  it("is offered only where the device can share files", () => {
    vi.stubGlobal("navigator", {});
    expect(canSharePdf()).toBe(false);
    vi.stubGlobal("navigator", { canShare: () => false });
    expect(canSharePdf()).toBe(false);
    vi.stubGlobal("navigator", { canShare: (d: ShareData) => d.files?.[0].type === "application/pdf" });
    expect(canSharePdf()).toBe(true);
  });

  it.each([
    ["AbortError", "done"],
    ["NotAllowedError", "tap-again"],
    ["DataError", "failed"],
  ])("%s means %s", async (name, result) => {
    vi.stubGlobal("navigator", { share: () => Promise.reject(Object.assign(new Error(), { name })) });
    expect(await shareFile(pdf)).toBe(result);
  });

  it("hands over the file", async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { share });
    expect(await shareFile(pdf)).toBe("done");
    expect(share).toHaveBeenCalledWith({ files: [pdf] });
  });
});

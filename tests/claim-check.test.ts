import { describe, it, expect } from "vitest";
import { computeAtsCoverage, extractNumericClaims, runClaimCheck } from "@/lib/claim-check";
import { SAMPLE_RESUME_EN } from "@/lib/schema";

describe("extractNumericClaims", () => {
  it("captures metrics and ignores plain years", () => {
    const claims = extractNumericClaims("From 2020 to 2024 grew revenue by $2.4M and cut latency 42%.");
    expect(claims).toContain("$2.4m");
    expect(claims).toContain("42%");
    expect(claims).not.toContain("2020");
    expect(claims).not.toContain("2024");
  });
});

describe("runClaimCheck", () => {
  it("flags invented percentages at strict level 0", () => {
    const doc = {
      ...SAMPLE_RESUME_EN,
      aiChanges: [
        {
          section: "experience",
          target: "bullet-1",
          original: "Improved API latency.",
          revised: "Improved API latency by 87% across 40 microservices.",
          changeType: "rewritten" as const,
          reason: "Quantified impact.",
        },
        {
          section: "experience",
          target: "bullet-2",
          original: "Reduced checkout latency by 42%.",
          revised: "Cut checkout latency by 42%.",
          changeType: "rewritten" as const,
          reason: "Tightened wording.",
        },
      ],
    };
    const checked = runClaimCheck(doc, "Reduced checkout latency by 42%.", 0);
    expect(checked.aiChanges[0].ungroundedClaim).toBe(true);
    expect(checked.aiChanges[1].ungroundedClaim).toBe(false);
  });
});

describe("computeAtsCoverage", () => {
  it("reports matched and missing technical keywords", () => {
    const cov = computeAtsCoverage(
      SAMPLE_RESUME_EN,
      "Required: TypeScript, Next.js, PostgreSQL, Kubernetes, Terraform, AWS."
    );
    expect(cov.matched).toContain("TypeScript");
    expect(cov.matched).toContain("PostgreSQL");
    expect(cov.missing).toContain("Kubernetes");
    expect(cov.score).toBeGreaterThan(30);
    expect(cov.score).toBeLessThan(100);
  });
});

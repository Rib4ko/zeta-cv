import { describe, it, expect } from "vitest";
import { LLM_RESUME_JSON_SCHEMA } from "@/lib/schema";
import { normalizeLlmResume } from "@/lib/llm/normalize";

function assertStrictObject(node: unknown, path = "$") {
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (obj.type === "object") {
    expect(obj.additionalProperties, `${path}.additionalProperties`).toBe(false);
    const props = Object.keys((obj.properties as Record<string, unknown>) ?? {});
    const req = (obj.required as string[]) ?? [];
    for (const key of props) {
      expect(req, `${path}.required missing ${key}`).toContain(key);
    }
    for (const [k, v] of Object.entries((obj.properties as Record<string, unknown>) ?? {})) {
      assertStrictObject(v, `${path}.${k}`);
    }
  }
  if (obj.type === "array" && obj.items) {
    assertStrictObject(obj.items, `${path}[]`);
  }
}

describe("LLM_RESUME_JSON_SCHEMA", () => {
  it("satisfies Groq strict json_schema rules at every nesting level", () => {
    expect(LLM_RESUME_JSON_SCHEMA.strict).toBe(true);
    assertStrictObject(LLM_RESUME_JSON_SCHEMA.schema);
  });
});

describe("normalizeLlmResume", () => {
  it("strips code fences, thinking tags, stray bullet symbols, and divider lines", () => {
    const dirty = `<think>reasoning</think>\n\`\`\`json\n{
      "language": "en",
      "direction": "ltr",
      "basics": { "name": "  Amina   K. ", "headline": "Engineer", "location": "Rabat", "phone": "+212 6 00 00 00 00", "email": "amina@example.com", "links": ["github.com/amina"] },
      "summary": "---\\n• Built reliable APIs.\\n\\nImproved uptime.",
      "experience": [{ "id": "e1", "role": "SWE", "company": "Acme", "location": "Rabat", "period": "2022–2025", "bullets": ["• Shipped Next.js platform", "- Cut cost by 30%"] }],
      "projects": [],
      "education": [],
      "skills": [{ "group": "Core", "items": ["TypeScript", "SQL"] }],
      "languages": ["English"],
      "certifications": [],
      "targetKeywordsMatched": ["Next.js"],
      "aiChanges": []
    }\n\`\`\``;
    const { document: res } = normalizeLlmResume(dirty, "en");
    expect(res.basics.name).toBe("Amina K.");
    expect(res.experience[0].bullets[0]).toBe("Shipped Next.js platform");
    expect(res.experience[0].bullets[1]).toBe("Cut cost by 30%");
    expect(res.summary).not.toContain("•");
    expect(res.summary).not.toContain("---");
  });
});

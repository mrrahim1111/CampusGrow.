import { describe, expect, it } from "vitest";
import { parseAndValidateOllamaDraft } from "./ollama";

describe("parseAndValidateOllamaDraft", () => {
  it("accepts valid 5-level curriculum JSON", () => {
    const raw = JSON.stringify({
      title: "AI Engineer Curriculum",
      summary: "Five-level structured path for AI Engineering.",
      estimatedHours: 140,
      levels: [1, 2, 3, 4, 5].map((n) => ({
        levelNumber: n,
        title: `Level ${n}`,
        purpose: `Purpose for level ${n}`,
        recommendedCourseSlugs: ["python-programming"],
        suggestedNewTopics: ["Evaluation Harness"],
      })),
    });

    const parsed = parseAndValidateOllamaDraft(raw);
    expect(parsed.levels).toHaveLength(5);
    expect(parsed.title).toBe("AI Engineer Curriculum");
  });

  it("rejects malformed JSON or missing levels", () => {
    expect(() => parseAndValidateOllamaDraft("{bad json")).toThrow(
      "invalid JSON",
    );
    expect(() =>
      parseAndValidateOllamaDraft(
        JSON.stringify({
          title: "Incomplete",
          summary: "Only one level",
          estimatedHours: 50,
          levels: [
            {
              levelNumber: 1,
              title: "Level 1",
              purpose: "Foundations",
              recommendedCourseSlugs: ["python-programming"],
            },
          ],
        }),
      ),
    ).toThrow("failed validation");
  });
});

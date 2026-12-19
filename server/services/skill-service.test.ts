import { describe, expect, it } from "vitest";
import { deriveSkillProficiency } from "./skill-service";

describe("deriveSkillProficiency", () => {
  it("does not award professional proficiency without evaluated projects and high assessment score", () => {
    const quizzesOnly = deriveSkillProficiency({
      quizPassCount: 10,
      bestAssessmentScore: 95,
      evaluatedProjectCount: 0,
    });
    expect(quizzesOnly.proficiency).toBe("intermediate");

    const fullEvidence = deriveSkillProficiency({
      quizPassCount: 4,
      bestAssessmentScore: 90,
      evaluatedProjectCount: 2,
    });
    expect(fullEvidence.proficiency).toBe("professional");
  });
});

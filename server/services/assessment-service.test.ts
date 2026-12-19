import { describe, expect, it } from "vitest";
import { gradeAssessmentQuestion } from "./assessment-service";

describe("gradeAssessmentQuestion", () => {
  it("grades mcq and true_false questions case-insensitively", () => {
    expect(
      gradeAssessmentQuestion(
        {
          questionType: "mcq",
          correctOptionKey: "b",
          acceptedAnswersJson: [],
        },
        "B",
      ),
    ).toBe(true);

    expect(
      gradeAssessmentQuestion(
        {
          questionType: "true_false",
          correctOptionKey: "false",
          acceptedAnswersJson: [],
        },
        "true",
      ),
    ).toBe(false);
  });

  it("grades multi_select regardless of option order", () => {
    expect(
      gradeAssessmentQuestion(
        {
          questionType: "multi_select",
          correctOptionKey: "a,c",
          acceptedAnswersJson: [],
        },
        "c,a",
      ),
    ).toBe(true);

    expect(
      gradeAssessmentQuestion(
        {
          questionType: "multi_select",
          correctOptionKey: "a,c",
          acceptedAnswersJson: [],
        },
        "a",
      ),
    ).toBe(false);
  });

  it("grades short_answer against acceptedAnswersJson", () => {
    expect(
      gradeAssessmentQuestion(
        {
          questionType: "short_answer",
          correctOptionKey: "ON CONFLICT",
          acceptedAnswersJson: ["insert on conflict"],
        },
        "Use INSERT ... ON CONFLICT DO UPDATE",
      ),
    ).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { scoreKnowledgeCheck } from "./learning-service";

describe("scoreKnowledgeCheck", () => {
  const questions = [
    {
      id: "q1",
      prompt: "Q1",
      options: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
      correctOptionKey: "b",
      explanation: "B is correct",
    },
    {
      id: "q2",
      prompt: "Q2",
      options: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
      correctOptionKey: "a",
      explanation: "A is correct",
    },
    {
      id: "q3",
      prompt: "Q3",
      options: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
      correctOptionKey: "a",
      explanation: "A is correct",
    },
    {
      id: "q4",
      prompt: "Q4",
      options: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
      correctOptionKey: "b",
      explanation: "B is correct",
    },
    {
      id: "q5",
      prompt: "Q5",
      options: [{ key: "a", label: "A" }, { key: "b", label: "B" }],
      correctOptionKey: "a",
      explanation: "A is correct",
    },
  ];

  it("passes when 3 or more of 5 questions are correct", () => {
    const res = scoreKnowledgeCheck(questions, {
      q1: "b",
      q2: "a",
      q3: "a",
      q4: "a",
      q5: "b",
    });

    expect(res.score).toBe(3);
    expect(res.totalQuestions).toBe(5);
    expect(res.passed).toBe(true);
  });

  it("fails when fewer than 3 of 5 questions are correct", () => {
    const res = scoreKnowledgeCheck(questions, {
      q1: "b",
      q2: "b",
      q3: "b",
      q4: "a",
      q5: "b",
    });

    expect(res.score).toBe(1);
    expect(res.passed).toBe(false);
  });
});

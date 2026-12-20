import { describe, expect, it } from "vitest";
import { validateGeneratedDraft } from "./gemini-content-engine";

describe("Gemini Content Validation Guardrails", () => {
  it("validates complete structured lessons and rejects broken answer keys", () => {
    const validLesson = {
      slug: "python-dictionaries",
      title: "Python Dictionaries & Hashing",
      estimatedMinutes: 20,
      learningObjectives: ["Understand hash tables", "Use dict methods cleanly"],
      whatItIs: "A Python dictionary maps unique hashable keys to values in O(1) average time.",
      whyItExists: "Linear scans over arrays are too slow for key-value lookups.",
      howItIsUsed: "Create with curly braces or dict(), read safely with .get().",
      conceptExplanation: "Under the hood, CPython computes hash(key) to index compact slots.",
      analogy: "Think of a coat-check ticket number jumping straight to your locker.",
      internalMechanics: "CPython 3.7+ preserves insertion order via compact tables.",
      productionContext: "Used heavily in caching, request headers, and frequency maps.",
      commonMistakes: ["Mutating dict keys", "Using unhashable list keys"],
      bestPractices: ["Use .get() with defaults", "Keep keys immutable"],
      keyTakeaways: ["Average O(1) lookup", "Order preserving since Python 3.7"],
      practiceExercises: ["Count word frequencies in a sentence."],
      codeExamples: [
        {
          language: "python",
          title: "Word Frequency Counter",
          code: "counts = {}\nfor w in ['a', 'b', 'a']:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)",
        },
      ],
      knowledgeCheck: [1, 2, 3, 4, 5].map((i) => ({
        id: `q${i}`,
        prompt: `Sample question number ${i} about Python dictionaries?`,
        options: [
          { key: "a", label: "O(1) average" },
          { key: "b", label: "O(N^2)" },
          { key: "c", label: "Random" },
          { key: "d", label: "Unordered binary" },
        ],
        correctOptionKey: "a",
        explanation: "Dictionaries provide O(1) average-case lookup via hashing.",
      })),
    };

    const ok = validateGeneratedDraft("lesson", validLesson);
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);

    const broken = {
      ...validLesson,
      knowledgeCheck: validLesson.knowledgeCheck.map((q, idx) =>
        idx === 0 ? { ...q, correctOptionKey: "z" } : q,
      ),
    };
    const bad = validateGeneratedDraft("lesson", broken);
    expect(bad.valid).toBe(false);
    expect(bad.errors[0]).toContain("correctOptionKey");
  });

  it("warns when generated challenges lack hidden test cases", () => {
    const report = validateGeneratedDraft("challenge", {
      slug: "sum-two",
      title: "Sum Two",
      category: "dsa",
      dsaTopicSlug: "arrays",
      difficulty: "easy",
      problemStatement: "Read two integers from stdin and print their sum.",
      inputFormat: "Two integers",
      outputFormat: "Single integer",
      constraintsText: "-1000 <= a, b <= 1000",
      examples: [{ input: "2 3", output: "5" }],
      starterCodePython: "print(sum(map(int, input().split())))",
      starterCodeJs: "console.log(0);",
      solutionCodePython: "import sys; print(sum(map(int, sys.stdin.read().split())))",
      solutionCodeJs: "console.log(readInput().trim().split(/\\s+/).reduce((a,b)=>a+ +b,0));",
      complexityAnalysis: "Time O(1), Space O(1)",
      hints: ["Split stdin on whitespace and sum."],
      tags: ["Math"],
      testCases: [
        { inputPayload: "2 3", expectedStdout: "5", description: "Basic", isHidden: false },
        { inputPayload: "10 20", expectedStdout: "30", description: "Positive", isHidden: false },
      ],
    });
    expect(report.valid).toBe(true);
    expect(report.warnings.some((w) => w.includes("hidden"))).toBe(true);
  });
});

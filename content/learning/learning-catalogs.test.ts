import { describe, expect, it } from "vitest";
import {
  CODING_CHALLENGES_SEED,
  DSA_TOPICS_CATALOG,
} from "./dsa-challenges-catalog";
import {
  INTERACTIVE_EXERCISES_SEED,
  INTERVIEW_QUESTIONS_SEED,
} from "./exercises-interview-catalog";
import { PROGRAMMING_REFERENCES_SEED } from "./references-catalog";
import { TUTORIAL_TRACKS_SEED } from "./tutorials-catalog";

describe("CampusGrow Learning Platform Catalog Integrity", () => {
  it("contains all 25 technology tutorials with unique slugs", () => {
    const slugs = new Set(TUTORIAL_TRACKS_SEED.map((t) => t.slug));
    expect(TUTORIAL_TRACKS_SEED.length).toBeGreaterThanOrEqual(25);
    expect(slugs.size).toBe(TUTORIAL_TRACKS_SEED.length);
    for (const reqSlug of [
      "html",
      "css",
      "javascript",
      "typescript",
      "python",
      "sql",
      "react",
      "nextjs",
      "nodejs",
      "java",
      "c",
      "cpp",
      "csharp",
      "php",
      "angular",
      "vue",
      "flutter",
      "kotlin",
      "swift",
      "git",
      "linux",
      "docker",
      "aws",
      "machine-learning",
      "dsa",
    ]) {
      expect(slugs.has(reqSlug)).toBe(true);
    }
  });

  it("contains searchable programming references across core languages", () => {
    const refSlugs = new Set(PROGRAMMING_REFERENCES_SEED.map((r) => r.slug));
    expect(refSlugs.size).toBe(PROGRAMMING_REFERENCES_SEED.length);
    const techSlugs = new Set(
      PROGRAMMING_REFERENCES_SEED.map((r) => r.technologySlug),
    );
    expect(techSlugs.size).toBeGreaterThanOrEqual(8);
    for (const tech of ["python", "javascript", "html", "css", "sql"]) {
      expect(techSlugs.has(tech)).toBe(true);
    }
  });

  it("covers all 18 DSA topics, coding challenges with test cases, exercises, and 11 interview domains", () => {
    expect(DSA_TOPICS_CATALOG.length).toBe(18);
    expect(CODING_CHALLENGES_SEED.length).toBeGreaterThanOrEqual(8);
    for (const ch of CODING_CHALLENGES_SEED) {
      expect(ch.testCases.length).toBeGreaterThanOrEqual(2);
      expect(ch.testCases.some((tc) => !tc.isHidden)).toBe(true);
      expect(ch.testCases.some((tc) => tc.isHidden)).toBe(true);
    }
    expect(INTERACTIVE_EXERCISES_SEED.length).toBeGreaterThanOrEqual(5);
    const domains = new Set(INTERVIEW_QUESTIONS_SEED.map((q) => q.domainSlug));
    expect(domains.size).toBe(11);
  });
});

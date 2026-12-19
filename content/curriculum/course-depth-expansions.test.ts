import { describe, expect, it } from "vitest";
import { ALL_COURSE_EXPANSIONS } from "./course-depth-expansions";

describe("ALL_COURSE_EXPANSIONS", () => {
  it("covers all 27 shared courses with valid non-duplicate lessons and 5-question checks", () => {
    expect(ALL_COURSE_EXPANSIONS.length).toBe(27);

    const courseSlugs = new Set<string>();
    const lessonSlugs = new Set<string>();

    for (const expansion of ALL_COURSE_EXPANSIONS) {
      expect(courseSlugs.has(expansion.courseSlug)).toBe(false);
      courseSlugs.add(expansion.courseSlug);

      expect(expansion.subCourses.length).toBeGreaterThan(0);
      for (const sc of expansion.subCourses) {
        expect(sc.modules.length).toBeGreaterThan(0);
        for (const mod of sc.modules) {
          expect(mod.topics.length).toBeGreaterThan(0);
          for (const topic of mod.topics) {
            expect(lessonSlugs.has(topic.lesson.slug)).toBe(false);
            lessonSlugs.add(topic.lesson.slug);

            const content = topic.lesson.content;
            expect((content.whatItIs ?? "").length).toBeGreaterThan(20);
            expect((content.whyItExists ?? "").length).toBeGreaterThan(20);
            expect((content.howItIsUsed ?? "").length).toBeGreaterThan(20);
            expect(content.codeExamples?.length).toBeGreaterThan(0);
            expect(content.knowledgeCheck).toHaveLength(5);
          }
        }
      }
    }
  });
});

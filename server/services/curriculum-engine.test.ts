import { describe, expect, it } from "vitest";
import {
  analyzeCurriculumCoverage,
  validateCurriculumHierarchyCompleteness,
} from "./curriculum-engine";

describe("analyzeCurriculumCoverage", () => {
  it("detects duplicate courses, missing prerequisites, and uncovered skills", () => {
    const report = analyzeCurriculumCoverage({
      requiredSkillSlugs: ["python", "sql-postgres", "llm-systems"],
      levels: [
        {
          levelNumber: 1,
          courses: [
            {
              slug: "python-programming",
              estimatedMinutes: 120,
              prerequisites: [],
              skillSlugs: ["python"],
            },
          ],
        },
        {
          levelNumber: 2,
          courses: [
            {
              slug: "python-programming",
              estimatedMinutes: 120,
              prerequisites: [],
              skillSlugs: ["python"],
            },
            {
              slug: "applied-ai-and-llm-systems",
              estimatedMinutes: 90,
              prerequisites: ["http-and-backend-foundations"],
              skillSlugs: ["llm-systems"],
            },
          ],
        },
      ],
    });

    expect(report.totalLevels).toBe(2);
    expect(report.totalCourses).toBe(3);
    expect(report.estimatedMinutes).toBe(330);
    expect(report.duplicateCourseSlugs).toEqual(["python-programming"]);
    expect(report.uncoveredSkillSlugs).toEqual(["sql-postgres"]);
    expect(report.missingPrerequisites).toEqual([
      {
        courseSlug: "applied-ai-and-llm-systems",
        missingPrereqSlug: "http-and-backend-foundations",
      },
    ]);
  });
});

describe("validateCurriculumHierarchyCompleteness", () => {
  const makeCourse = (slug: string, overrides?: Partial<{
    subCoursesCount: number;
    modulesCount: number;
    topicsCount: number;
    publishedLessonsCount: number;
    resourcesCount: number;
    allLessonsHaveKnowledgeCheck: boolean;
  }>) => ({
    slug,
    subCoursesCount: 1,
    modulesCount: 1,
    topicsCount: 1,
    publishedLessonsCount: 1,
    resourcesCount: 1,
    allLessonsHaveKnowledgeCheck: true,
    ...overrides,
  });

  it("marks a role complete only when all 5 levels, course hierarchies, project, and assessment are present", () => {
    const result = validateCurriculumHierarchyCompleteness({
      levels: [1, 2, 3, 4, 5].map((levelNumber) => ({
        levelNumber,
        courses: [makeCourse(`course-level-${levelNumber}`)],
      })),
      hasProjectTemplate: true,
      hasPublishedAssessment: true,
    });

    expect(result.isComplete).toBe(true);
    expect(result.coverageStatus).toBe("complete");
    expect(result.missingRequirements).toEqual([]);
  });

  it("marks a role awaiting_research when levels or project/assessment are missing", () => {
    const result = validateCurriculumHierarchyCompleteness({
      levels: [1, 2, 3].map((levelNumber) => ({
        levelNumber,
        courses: [makeCourse(`course-level-${levelNumber}`)],
      })),
      hasProjectTemplate: false,
      hasPublishedAssessment: false,
    });

    expect(result.isComplete).toBe(false);
    expect(result.coverageStatus).toBe("awaiting_research");
    expect(result.missingRequirements.length).toBeGreaterThanOrEqual(4);
  });

  it("marks a role incomplete when a course lacks sub-courses, lessons, resources, or knowledge checks", () => {
    const result = validateCurriculumHierarchyCompleteness({
      levels: [1, 2, 3, 4, 5].map((levelNumber) => ({
        levelNumber,
        courses: [
          levelNumber === 3
            ? makeCourse("broken-course", {
                subCoursesCount: 0,
                publishedLessonsCount: 0,
                resourcesCount: 0,
                allLessonsHaveKnowledgeCheck: false,
              })
            : makeCourse(`course-level-${levelNumber}`),
        ],
      })),
      hasProjectTemplate: true,
      hasPublishedAssessment: true,
    });

    expect(result.isComplete).toBe(false);
    expect(result.coverageStatus).toBe("awaiting_review");
    expect(result.missingRequirements).toEqual(
      expect.arrayContaining([
        'Course "broken-course" has no sub-courses',
        'Course "broken-course" has no published lessons',
        'Course "broken-course" has lessons missing complete content or 5-question checks',
        'Course "broken-course" has no learning resources',
      ]),
    );
  });
});

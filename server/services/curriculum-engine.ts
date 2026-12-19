import { and, asc, eq, inArray } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import {
  assessmentDefinitions,
  careerDomains,
  careerRoles,
  courses,
  courseSkills,
  curricula,
  curriculumCourses,
  curriculumLevels,
  lessonResources,
  lessons,
  lessonVersions,
  modules,
  projectTemplates,
  roleSkills,
  skills,
  subCourses,
  topics,
} from "@/server/db/schema";

export interface CurriculumCoverageReport {
  totalLevels: number;
  totalCourses: number;
  estimatedMinutes: number;
  duplicateCourseSlugs: string[];
  uncoveredSkillSlugs: string[];
  missingPrerequisites: Array<{ courseSlug: string; missingPrereqSlug: string }>;
}

export function analyzeCurriculumCoverage(input: {
  requiredSkillSlugs: string[];
  levels: Array<{
    levelNumber: number;
    courses: Array<{
      slug: string;
      estimatedMinutes: number;
      prerequisites: string[];
      skillSlugs: string[];
    }>;
  }>;
}): CurriculumCoverageReport {
  const seenCourses = new Set<string>();
  const duplicates = new Set<string>();
  const coveredSkills = new Set<string>();
  const missingPrerequisites: Array<{
    courseSlug: string;
    missingPrereqSlug: string;
  }> = [];

  let totalCourses = 0;
  let estimatedMinutes = 0;

  const sortedLevels = [...input.levels].sort(
    (a, b) => a.levelNumber - b.levelNumber,
  );

  for (const level of sortedLevels) {
    const coursesAddedBeforeOrInLevel = new Set(seenCourses);
    for (const c of level.courses) {
      totalCourses += 1;
      estimatedMinutes += c.estimatedMinutes;
      if (seenCourses.has(c.slug)) {
        duplicates.add(c.slug);
      }
      seenCourses.add(c.slug);
      for (const s of c.skillSlugs) {
        coveredSkills.add(s);
      }
      for (const prereq of c.prerequisites) {
        if (!coursesAddedBeforeOrInLevel.has(prereq) && !seenCourses.has(prereq)) {
          missingPrerequisites.push({
            courseSlug: c.slug,
            missingPrereqSlug: prereq,
          });
        }
      }
    }
  }

  const uncoveredSkillSlugs = input.requiredSkillSlugs.filter(
    (s) => !coveredSkills.has(s),
  );

  return {
    totalLevels: sortedLevels.length,
    totalCourses,
    estimatedMinutes,
    duplicateCourseSlugs: Array.from(duplicates),
    uncoveredSkillSlugs,
    missingPrerequisites,
  };
}

export async function listCareerDomainsAndRoles(filters?: {
  domainSlug?: string;
  query?: string;
  page?: number;
  limit?: number;
}) {
  const db = getDb();
  const [domains, roles, roleSkillRows] = await Promise.all([
    db.select().from(careerDomains).orderBy(asc(careerDomains.sortOrder)),
    db.select().from(careerRoles).where(eq(careerRoles.isActive, true)),
    db
      .select({
        roleId: roleSkills.roleId,
        importance: roleSkills.importance,
        slug: skills.slug,
        name: skills.name,
        category: skills.category,
      })
      .from(roleSkills)
      .innerJoin(skills, eq(roleSkills.skillId, skills.id)),
  ]);

  const domainById = new Map(domains.map((d) => [d.id, d]));
  const skillsByRole = new Map<
    string,
    Array<{ slug: string; name: string; category: string; importance: string }>
  >();

  for (const r of roleSkillRows) {
    const arr = skillsByRole.get(r.roleId) ?? [];
    arr.push({
      slug: r.slug,
      name: r.name,
      category: r.category,
      importance: r.importance,
    });
    skillsByRole.set(r.roleId, arr);
  }

  const q = filters?.query?.trim().toLowerCase() ?? "";
  const allMatched = roles
    .map((role) => ({
      ...role,
      domain: role.domainId ? domainById.get(role.domainId) ?? null : null,
      skills: skillsByRole.get(role.id) ?? [],
    }))
    .filter((r) => {
      if (filters?.domainSlug && r.domain?.slug !== filters.domainSlug) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        r.title,
        r.family,
        r.subcategory,
        r.summary,
        ...(r.aliasesJson ?? []),
        ...(r.specializationsJson ?? []),
        ...(r.languagesJson ?? []),
        ...(r.frameworksJson ?? []),
        ...(r.toolsJson ?? []),
        ...r.skills.map((s) => s.name),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

  const page = Math.max(1, filters?.page ?? 1);
  const limit = Math.min(200, Math.max(1, filters?.limit ?? 24));
  const total = allMatched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const paginatedRoles = allMatched.slice(offset, offset + limit);

  return {
    domains,
    roles: paginatedRoles,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getCareerProfileDetail(slug: string) {
  const db = getDb();
  const [role] = await db
    .select()
    .from(careerRoles)
    .where(and(eq(careerRoles.slug, slug), eq(careerRoles.isActive, true)));

  if (!role) {
    throw new AppError("NOT_FOUND", "Career role not found.", 404);
  }

  const [domainRow, skillRows, curriculumRows, roleProjects] = await Promise.all([
    role.domainId
      ? db.select().from(careerDomains).where(eq(careerDomains.id, role.domainId))
      : Promise.resolve([]),
    db
      .select({
        slug: skills.slug,
        name: skills.name,
        category: skills.category,
        importance: roleSkills.importance,
      })
      .from(roleSkills)
      .innerJoin(skills, eq(roleSkills.skillId, skills.id))
      .where(eq(roleSkills.roleId, role.id)),
    db
      .select()
      .from(curricula)
      .where(and(eq(curricula.roleId, role.id), eq(curricula.status, "published")))
      .limit(1),
    db
      .select()
      .from(projectTemplates)
      .where(eq(projectTemplates.roleId, role.id)),
  ]);

  const curriculum = curriculumRows[0] ?? null;
  let levels: Array<{
    id: string;
    levelNumber: number;
    title: string;
    purpose: string;
    courses: Array<{
      id: string;
      slug: string;
      title: string;
      description: string;
      difficulty: string;
      estimatedMinutes: number;
      isRequired: boolean;
      rationale: string;
      prerequisites: string[];
      skillsCovered: string[];
      subCourses: Array<{ id: string; title: string; slug: string }>;
      modules: Array<{
        id: string;
        title: string;
        topics: Array<{ id: string; title: string }>;
        lessons: Array<{ id: string; title: string; slug: string }>;
      }>;
    }>;
  }> = [];

  if (curriculum) {
    const levelRows = await db
      .select()
      .from(curriculumLevels)
      .where(eq(curriculumLevels.curriculumId, curriculum.id))
      .orderBy(asc(curriculumLevels.levelNumber));

    const levelIds = levelRows.map((l) => l.id);
    const levelCourseRows =
      levelIds.length > 0
        ? await db
            .select({
              levelId: curriculumCourses.levelId,
              position: curriculumCourses.position,
              isRequired: curriculumCourses.isRequired,
              rationale: curriculumCourses.rationale,
              course: courses,
            })
            .from(curriculumCourses)
            .innerJoin(courses, eq(curriculumCourses.courseId, courses.id))
            .where(inArray(curriculumCourses.levelId, levelIds))
            .orderBy(asc(curriculumCourses.position))
        : [];

    const courseIds = Array.from(
      new Set(levelCourseRows.map((r) => r.course.id)),
    );

    const [subCourseRows, moduleRows, lessonRows, topicRows] =
      courseIds.length > 0
        ? await Promise.all([
            db
              .select()
              .from(subCourses)
              .where(inArray(subCourses.courseId, courseIds))
              .orderBy(asc(subCourses.sortOrder)),
            db
              .select()
              .from(modules)
              .where(inArray(modules.courseId, courseIds))
              .orderBy(asc(modules.sortOrder)),
            db.select().from(lessons).orderBy(asc(lessons.sortOrder)),
            db.select().from(topics).orderBy(asc(topics.sortOrder)),
          ])
        : [[], [], [], []];

    levels = levelRows.map((lvl) => ({
      id: lvl.id,
      levelNumber: lvl.levelNumber,
      title: lvl.title,
      purpose: lvl.purpose,
      courses: levelCourseRows
        .filter((rc) => rc.levelId === lvl.id)
        .map((rc) => ({
          id: rc.course.id,
          slug: rc.course.slug,
          title: rc.course.title,
          description: rc.course.description,
          difficulty: rc.course.difficulty,
          estimatedMinutes: rc.course.estimatedMinutes,
          isRequired: rc.isRequired,
          rationale: rc.rationale,
          prerequisites: rc.course.prerequisitesJson ?? [],
          skillsCovered: rc.course.skillsCoveredJson ?? [],
          subCourses: subCourseRows
            .filter((sc) => sc.courseId === rc.course.id)
            .map((sc) => ({ id: sc.id, title: sc.title, slug: sc.slug })),
          modules: moduleRows
            .filter((m) => m.courseId === rc.course.id)
            .map((m) => ({
              id: m.id,
              title: m.title,
              topics: topicRows
                .filter((t) => t.moduleId === m.id)
                .map((t) => ({ id: t.id, title: t.title })),
              lessons: lessonRows
                .filter((l) => l.moduleId === m.id)
                .map((l) => ({ id: l.id, title: l.title, slug: l.slug })),
            })),
        })),
    }));
  }

  const coverage = analyzeCurriculumCoverage({
    requiredSkillSlugs: skillRows.map((s) => s.slug),
    levels: levels.map((l) => ({
      levelNumber: l.levelNumber,
      courses: l.courses.map((c) => ({
        slug: c.slug,
        estimatedMinutes: c.estimatedMinutes,
        prerequisites: c.prerequisites,
        skillSlugs: c.skillsCovered,
      })),
    })),
  });

  // Also load course-skill mappings for completeness if courses exist
  const courseSkillCount = await db.select().from(courseSkills).limit(1);

  return {
    role: {
      ...role,
      domain: domainRow[0] ?? null,
      skills: skillRows,
    },
    curriculum: curriculum
      ? {
          ...curriculum,
          levels,
          coverage,
        }
      : null,
    projects: roleProjects,
    hasSkillGraph: courseSkillCount.length > 0,
  };
}

export async function compareCareerRoles(slugs: string[]) {
  const unique = Array.from(new Set(slugs.filter(Boolean))).slice(0, 3);
  if (unique.length < 2) {
    throw new AppError(
      "BAD_REQUEST",
      "Select at least 2 roles to compare.",
      400,
    );
  }

  const details = await Promise.all(
    unique.map((slug) => getCareerProfileDetail(slug)),
  );
  return details;
}

export interface CurriculumCompletenessCheckInput {
  levels: Array<{
    levelNumber: number;
    courses: Array<{
      slug: string;
      subCoursesCount: number;
      modulesCount: number;
      topicsCount: number;
      publishedLessonsCount: number;
      resourcesCount: number;
      allLessonsHaveKnowledgeCheck: boolean;
    }>;
  }>;
  hasProjectTemplate: boolean;
  hasPublishedAssessment: boolean;
}

export interface CurriculumCompletenessResult {
  isComplete: boolean;
  coverageStatus: "complete" | "awaiting_review" | "awaiting_research";
  missingRequirements: string[];
}

export function validateCurriculumHierarchyCompleteness(
  input: CurriculumCompletenessCheckInput,
): CurriculumCompletenessResult {
  const missing: string[] = [];
  const levelNums = new Set(input.levels.map((l) => l.levelNumber));

  for (const required of [1, 2, 3, 4, 5]) {
    if (!levelNums.has(required)) {
      missing.push(`Missing curriculum level ${required}`);
    }
  }

  const seenCourses = new Set<string>();
  for (const lvl of input.levels) {
    if (lvl.courses.length === 0) {
      missing.push(`Level ${lvl.levelNumber} has no courses`);
    }
    for (const c of lvl.courses) {
      if (seenCourses.has(c.slug)) {
        missing.push(`Duplicate course "${c.slug}" across levels`);
      }
      seenCourses.add(c.slug);
      if (c.subCoursesCount === 0) {
        missing.push(`Course "${c.slug}" has no sub-courses`);
      }
      if (c.modulesCount === 0) {
        missing.push(`Course "${c.slug}" has no modules`);
      }
      if (c.topicsCount === 0) {
        missing.push(`Course "${c.slug}" has no topics`);
      }
      if (c.publishedLessonsCount === 0) {
        missing.push(`Course "${c.slug}" has no published lessons`);
      }
      if (!c.allLessonsHaveKnowledgeCheck) {
        missing.push(`Course "${c.slug}" has lessons missing complete content or 5-question checks`);
      }
      if (c.resourcesCount === 0) {
        missing.push(`Course "${c.slug}" has no learning resources`);
      }
    }
  }

  if (!input.hasProjectTemplate) {
    missing.push("No role or course project template mapped");
  }
  if (!input.hasPublishedAssessment) {
    missing.push("No published assessment mapped");
  }

  if (missing.length === 0) {
    return {
      isComplete: true,
      coverageStatus: "complete",
      missingRequirements: [],
    };
  }

  return {
    isComplete: false,
    coverageStatus: levelNums.size < 5 ? "awaiting_research" : "awaiting_review",
    missingRequirements: missing,
  };
}

export async function evaluateRoleCurriculumCompleteness(
  roleId: string,
): Promise<CurriculumCompletenessResult> {
  const db = getDb();
  const [roleCurriculum] = await db
    .select()
    .from(curricula)
    .where(and(eq(curricula.roleId, roleId), eq(curricula.status, "published")))
    .limit(1);

  if (!roleCurriculum) {
    return {
      isComplete: false,
      coverageStatus: "awaiting_research",
      missingRequirements: ["No published curriculum found for role"],
    };
  }

  const levelRows = await db
    .select()
    .from(curriculumLevels)
    .where(eq(curriculumLevels.curriculumId, roleCurriculum.id))
    .orderBy(asc(curriculumLevels.levelNumber));

  const levelIds = levelRows.map((l) => l.id);
  const levelCourses =
    levelIds.length > 0
      ? await db
          .select({
            levelId: curriculumCourses.levelId,
            courseId: courses.id,
            slug: courses.slug,
          })
          .from(curriculumCourses)
          .innerJoin(courses, eq(curriculumCourses.courseId, courses.id))
          .where(inArray(curriculumCourses.levelId, levelIds))
      : [];

  const courseIds = Array.from(new Set(levelCourses.map((c) => c.courseId)));

  const [subRows, modRows, topRows, lesRows, resRows, roleProjects, publishedVersions] =
    await Promise.all([
      courseIds.length > 0
        ? db.select().from(subCourses).where(inArray(subCourses.courseId, courseIds))
        : Promise.resolve([]),
      courseIds.length > 0
        ? db.select().from(modules).where(inArray(modules.courseId, courseIds))
        : Promise.resolve([]),
      db.select().from(topics),
      db.select().from(lessons),
      db.select().from(lessonResources),
      db.select().from(projectTemplates).where(eq(projectTemplates.roleId, roleId)),
      db
        .select({ id: lessonVersions.id, contentJson: lessonVersions.contentJson })
        .from(lessonVersions)
        .where(eq(lessonVersions.isPublished, true)),
    ]);

  // Also check if course-level templates/assessments exist for mapped courses
  const courseTemplates =
    courseIds.length > 0
      ? await db
          .select()
          .from(projectTemplates)
          .where(inArray(projectTemplates.courseId, courseIds))
      : [];

  const mappedAssessments =
    courseIds.length > 0
      ? await db
          .select()
          .from(assessmentDefinitions)
          .where(
            and(
              eq(assessmentDefinitions.isPublished, true),
              inArray(assessmentDefinitions.courseId, courseIds),
            ),
          )
      : [];

  const anyPublishedAssessments =
    mappedAssessments.length > 0
      ? true
      : (
          await db
            .select()
            .from(assessmentDefinitions)
            .where(eq(assessmentDefinitions.isPublished, true))
            .limit(1)
        ).length > 0;

  const versionMap = new Map(publishedVersions.map((v) => [v.id, v.contentJson]));

  const levelsInput = levelRows.map((lvl) => {
    const mapped = levelCourses.filter((lc) => lc.levelId === lvl.id);
    return {
      levelNumber: lvl.levelNumber,
      courses: mapped.map((c) => {
        const cSubs = subRows.filter((s) => s.courseId === c.courseId);
        const cMods = modRows.filter((m) => m.courseId === c.courseId);
        const modIds = new Set(cMods.map((m) => m.id));
        const cTopics = topRows.filter((t) => modIds.has(t.moduleId));
        const cLessons = lesRows.filter((l) => modIds.has(l.moduleId));
        const lessonIds = new Set(cLessons.map((l) => l.id));
        const cResources = resRows.filter((r) => lessonIds.has(r.lessonId));

        const publishedCourseLessons = cLessons.filter(
          (l) => l.currentVersionId && versionMap.has(l.currentVersionId),
        );
        const allValid =
          publishedCourseLessons.length > 0 &&
          publishedCourseLessons.every((l) => {
            const content = versionMap.get(l.currentVersionId!);
            return (
              Boolean(content) &&
              Boolean(content!.whatItIs || content!.conceptExplanation) &&
              content!.knowledgeCheck.length === 5 &&
              content!.codeExamples.length >= 1
            );
          });

        return {
          slug: c.slug,
          subCoursesCount: cSubs.length,
          modulesCount: cMods.length,
          topicsCount: cTopics.length,
          publishedLessonsCount: publishedCourseLessons.length,
          resourcesCount: cResources.length,
          allLessonsHaveKnowledgeCheck: allValid,
        };
      }),
    };
  });

  return validateCurriculumHierarchyCompleteness({
    levels: levelsInput,
    hasProjectTemplate: roleProjects.length > 0 || courseTemplates.length > 0,
    hasPublishedAssessment: anyPublishedAssessments,
  });
}

import { and, eq, inArray } from "drizzle-orm";
import { ASSESSMENTS_CATALOG } from "../content/assessments/catalog";
import { CAREER_ROLES_CATALOG } from "../content/careers/catalog";
import { SKILLS_CATALOG } from "../content/careers/skills";
import {
  resolveRoleTaxonomyMetadata,
  TAXONOMY_35_DOMAINS,
  type CurriculumTemplateKey,
} from "../content/careers/taxonomy";
import { CURRICULUM_CATALOG } from "../content/curriculum/catalog";
import { ALL_COURSE_EXPANSIONS } from "../content/curriculum/course-depth-expansions";
import type { SubCourseSeed } from "../content/curriculum/course-depth-expansions-1";
import { DOMAIN_SPECIFIC_COURSES } from "../content/curriculum/domain-courses";
import { EXTRA_REUSABLE_COURSES } from "../content/curriculum/extra-courses";
import { SHARED_CSE_COURSES_PART_1 } from "../content/curriculum/shared-courses-part1";
import { SHARED_CSE_COURSES_PART_2 } from "../content/curriculum/shared-courses-part2";
import { PROJECT_TEMPLATES } from "../content/projects/templates";
import { getDb } from "../server/db";
import {
  assessmentDefinitions,
  assessmentQuestions,
  careerCategories,
  careerDomains,
  careerRoles,
  courses,
  courseSkills,
  curricula,
  curriculumCourses,
  curriculumLevels,
  lessons,
  lessonResources,
  lessonVersions,
  modules,
  projectTemplates,
  roleSkills,
  skills,
  subCourses,
  topics,
  tracks,
  type LessonContentPayload,
} from "../server/db/schema";
import {
  evaluateRoleCurriculumCompleteness,
  validateCurriculumHierarchyCompleteness,
} from "../server/services/curriculum-engine";

const DEFAULT_LEVEL_TEMPLATES = [
  { levelNumber: 1, title: "Level 1 — Foundations", purpose: "Build core computer science, programming, and algorithmic fundamentals." },
  { levelNumber: 2, title: "Level 2 — Core Technologies", purpose: "Develop essential backend, database, hardware, or frontend engineering mastery." },
  { levelNumber: 3, title: "Level 3 — Advanced Technologies", purpose: "Deepen specialized technical expertise and system integration." },
  { levelNumber: 4, title: "Level 4 — Professional Engineering", purpose: "Apply security, workload isolation, testing, and production engineering practices." },
  { levelNumber: 5, title: "Level 5 — Career Preparation & Specialization", purpose: "Complete capstone projects, architecture reviews, and readiness checks." },
] as const;

const LEGACY_DUPLICATE_COURSE_SLUGS = [
  "http-and-web-architecture",
  "dsa-in-practice",
  "modern-react-typescript",
  "relational-databases-sql",
  "containers-cicd-security",
  "ai-engineering-tooling",
];

function enrichLessonDefaults(
  title: string,
  content: LessonContentPayload,
): LessonContentPayload {
  return {
    ...content,
    learningObjectives:
      content.learningObjectives && content.learningObjectives.length > 0
        ? content.learningObjectives
        : [
            `Understand what ${title} is and the engineering problem it solves.`,
            `Apply ${title} safely in real-world systems and avoid common pitfalls.`,
          ],
    commonMistakes:
      content.commonMistakes && content.commonMistakes.length > 0
        ? content.commonMistakes
        : [
            "Relying on client-side checks alone without server enforcement.",
            "Skipping edge-case validation and failing to verify behavior with tests.",
          ],
    bestPractices:
      content.bestPractices && content.bestPractices.length > 0
        ? content.bestPractices
        : [
            "Keep interfaces explicit, typed, and verified against automated tests.",
            "Separate business logic from UI presentation and persistence details.",
          ],
    keyTakeaways:
      content.keyTakeaways && content.keyTakeaways.length > 0
        ? content.keyTakeaways
        : [
            content.whatItIs ?? content.conceptExplanation ?? title,
            content.productionContext,
          ],
    practiceExercises:
      content.practiceExercises && content.practiceExercises.length > 0
        ? content.practiceExercises
        : [
            `Trace the code example for "${title}" and verify an edge case in CampusGrow Studio.`,
          ],
    relatedTopics: content.relatedTopics ?? [],
    estimatedMinutes: content.estimatedMinutes ?? 20,
  };
}

function coursesForTemplateKey(
  templateKey: CurriculumTemplateKey,
): Record<number, string[]> {
  switch (templateKey) {
    case "frontend":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["modern-react-nextjs", "uiux-design-systems-and-a11y"],
        3: ["http-and-backend-foundations"],
        4: ["software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "backend":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["http-and-backend-foundations", "relational-databases-postgresql"],
        3: ["python-programming", "cybersecurity-and-network-defense"],
        4: ["cloud-containers-and-devops", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "mobile":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["mobile-app-engineering", "http-and-backend-foundations"],
        3: ["relational-databases-postgresql", "uiux-design-systems-and-a11y"],
        4: ["software-testing-and-qa", "cybersecurity-and-network-defense"],
        5: ["capstone-and-career-readiness"],
      };
    case "ai":
      return {
        1: ["python-programming", "data-structures-and-algorithms"],
        2: ["http-and-backend-foundations", "relational-databases-postgresql"],
        3: ["applied-ai-and-llm-systems", "machine-learning-foundations"],
        4: ["isolated-cloud-execution", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "ml":
      return {
        1: ["python-programming", "data-structures-and-algorithms"],
        2: ["relational-databases-postgresql", "machine-learning-foundations"],
        3: ["applied-ai-and-llm-systems", "data-pipelines-and-warehousing"],
        4: ["cloud-containers-and-devops", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "data_science":
      return {
        1: ["python-programming", "git-and-engineering-workflows"],
        2: ["relational-databases-postgresql", "machine-learning-foundations"],
        3: ["data-pipelines-and-warehousing"],
        4: ["software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "data_eng":
      return {
        1: ["python-programming", "data-structures-and-algorithms"],
        2: ["relational-databases-postgresql", "database-internals-and-dbre"],
        3: ["data-pipelines-and-warehousing"],
        4: ["cloud-containers-and-devops", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "security":
      return {
        1: ["git-and-engineering-workflows", "python-programming"],
        2: ["http-and-backend-foundations", "computer-networking-and-protocols"],
        3: ["cybersecurity-and-network-defense"],
        4: ["cloud-containers-and-devops", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "cloud":
      return {
        1: ["git-and-engineering-workflows", "python-programming"],
        2: ["computer-networking-and-protocols", "cloud-containers-and-devops"],
        3: ["relational-databases-postgresql", "cybersecurity-and-network-defense"],
        4: ["isolated-cloud-execution", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "networking":
      return {
        1: ["git-and-engineering-workflows", "python-programming"],
        2: ["computer-networking-and-protocols"],
        3: ["cybersecurity-and-network-defense", "cloud-containers-and-devops"],
        4: ["isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "database":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["relational-databases-postgresql"],
        3: ["database-internals-and-dbre", "data-pipelines-and-warehousing"],
        4: ["cloud-containers-and-devops"],
        5: ["capstone-and-career-readiness"],
      };
    case "embedded_iot":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["embedded-c-and-rtos"],
        3: ["iot-edge-and-telemetry", "computer-networking-and-protocols"],
        4: ["cybersecurity-and-network-defense", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "robotics":
      return {
        1: ["python-programming", "data-structures-and-algorithms"],
        2: ["embedded-c-and-rtos", "machine-learning-foundations"],
        3: ["robotics-kinematics-and-ros2"],
        4: ["systems-programming-os-compilers", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "vlsi":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["embedded-c-and-rtos"],
        3: ["vlsi-rtl-and-hardware-design"],
        4: ["systems-programming-os-compilers", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "graphics_game_xr":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["systems-programming-os-compilers"],
        3: ["graphics-shaders-and-game-engines"],
        4: ["uiux-design-systems-and-a11y", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "blockchain":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["http-and-backend-foundations", "cybersecurity-and-network-defense"],
        3: ["blockchain-cryptography-and-web3"],
        4: ["software-testing-and-qa", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "quantum_research":
      return {
        1: ["python-programming", "data-structures-and-algorithms"],
        2: ["systems-programming-os-compilers", "machine-learning-foundations"],
        3: ["quantum-computing-fundamentals"],
        4: ["software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "systems":
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["embedded-c-and-rtos", "computer-networking-and-protocols"],
        3: ["systems-programming-os-compilers"],
        4: ["database-internals-and-dbre", "isolated-cloud-execution"],
        5: ["capstone-and-career-readiness"],
      };
    case "qa":
      return {
        1: ["git-and-engineering-workflows", "python-programming"],
        2: ["http-and-backend-foundations", "software-testing-and-qa"],
        3: ["modern-react-nextjs", "cybersecurity-and-network-defense"],
        4: ["cloud-containers-and-devops"],
        5: ["capstone-and-career-readiness"],
      };
    case "design":
      return {
        1: ["git-and-engineering-workflows", "uiux-design-systems-and-a11y"],
        2: ["modern-react-nextjs"],
        3: ["product-engineering-and-architecture"],
        4: ["software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    case "product_mgmt":
      return {
        1: ["git-and-engineering-workflows", "http-and-backend-foundations"],
        2: ["product-engineering-and-architecture", "uiux-design-systems-and-a11y"],
        3: ["relational-databases-postgresql", "applied-ai-and-llm-systems"],
        4: ["cloud-containers-and-devops", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
    default:
      return {
        1: ["git-and-engineering-workflows", "data-structures-and-algorithms"],
        2: ["http-and-backend-foundations", "modern-react-nextjs"],
        3: ["relational-databases-postgresql", "python-programming"],
        4: ["isolated-cloud-execution", "software-testing-and-qa"],
        5: ["capstone-and-career-readiness"],
      };
  }
}

const BASE_COURSE_SKILL_HINTS: Record<string, string[]> = {
  "http-and-backend-foundations": ["http-apis", "app-security"],
  "data-structures-and-algorithms": ["data-structures", "typescript"],
  "relational-databases-postgresql": ["sql-postgres", "data-modeling"],
  "modern-react-nextjs": ["react-nextjs", "typescript", "uiux-a11y"],
  "isolated-cloud-execution": ["docker-linux", "app-security"],
};

async function runInBatches<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    const chunkRes = await Promise.all(chunk.map(worker));
    results.push(...chunkRes);
  }
  return results;
}

async function seed() {
  const db = getDb();

  // 1. Seed 35 Career Domains
  await runInBatches(TAXONOMY_35_DOMAINS, 8, (domain) =>
    db
      .insert(careerDomains)
      .values(domain)
      .onConflictDoUpdate({
        target: careerDomains.slug,
        set: {
          name: domain.name,
          description: domain.description,
          sortOrder: domain.sortOrder,
        },
      }),
  );
  const allDomains = await db.select().from(careerDomains);
  const domainMap = new Map(allDomains.map((d) => [d.slug, d.id]));

  // 2. Seed Skills Catalog (30 core CSE skills)
  await runInBatches(SKILLS_CATALOG, 8, (skill) =>
    db
      .insert(skills)
      .values({
        slug: skill.slug,
        name: skill.name,
        category: skill.category,
        description: skill.description,
        difficulty: skill.difficulty,
        technologiesJson: skill.technologies,
        prerequisitesJson: skill.prerequisites,
        assessmentCriteria: skill.assessmentCriteria,
      })
      .onConflictDoUpdate({
        target: skills.slug,
        set: {
          name: skill.name,
          category: skill.category,
          description: skill.description,
          difficulty: skill.difficulty,
          technologiesJson: skill.technologies,
          prerequisitesJson: skill.prerequisites,
          assessmentCriteria: skill.assessmentCriteria,
        },
      }),
  );
  const allSkills = await db.select().from(skills);
  const skillMap = new Map(allSkills.map((s) => [s.slug, s.id]));

  // 3. Seed Categories & Career Roles (initial coverage_status starts awaiting_research until verified!)
  const categoryDefs = new Map<
    string,
    { domainId: string; slug: string; name: string; description: string }
  >();
  for (const role of CAREER_ROLES_CATALOG) {
    const meta = resolveRoleTaxonomyMetadata(role);
    const domainId = domainMap.get(meta.domainSlug);
    if (!domainId) continue;
    const catSlug = `${meta.domainSlug}--${meta.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    if (!categoryDefs.has(catSlug)) {
      categoryDefs.set(catSlug, {
        domainId,
        slug: catSlug,
        name: meta.category,
        description: `${meta.category} roles inside ${meta.subcategory}.`,
      });
    }
  }
  if (categoryDefs.size > 0) {
    await db
      .insert(careerCategories)
      .values(Array.from(categoryDefs.values()))
      .onConflictDoNothing();
  }
  const allCategories = await db.select().from(careerCategories);
  const categoryMap = new Map(allCategories.map((c) => [c.slug, c.id]));

  await runInBatches(CAREER_ROLES_CATALOG, 8, (role) => {
    const meta = resolveRoleTaxonomyMetadata(role);
    const domainId = domainMap.get(meta.domainSlug) ?? null;
    const catSlug = `${meta.domainSlug}--${meta.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const categoryId = domainId ? (categoryMap.get(catSlug) ?? null) : null;

    return db
      .insert(careerRoles)
      .values({
        domainId,
        categoryId,
        slug: role.slug,
        title: role.title,
        family: role.family,
        subcategory: meta.subcategory,
        aliasesJson: meta.aliases,
        specializationsJson: meta.specializations,
        sourceReferencesJson: meta.sourceReferences,
        reviewStatus: "under_review",
        coverageStatus: "awaiting_research",
        summary: role.summary,
        dayToDay: role.dayToDay,
        overview: role.overview,
        difficulty: role.difficulty,
        estimatedWeeks: role.estimatedWeeks,
        languagesJson: role.languages,
        frameworksJson: role.frameworks,
        toolsJson: role.tools,
        softSkillsJson: role.softSkills,
        mathRequirementsJson: role.mathRequirements,
        csPrerequisitesJson: role.csPrerequisites,
        industryApplicationsJson: role.industryApplications,
        careerProgressionJson: role.careerProgression,
        relatedRoleSlugsJson: role.relatedRoleSlugs,
      })
      .onConflictDoUpdate({
        target: careerRoles.slug,
        set: {
          domainId,
          categoryId,
          title: role.title,
          family: role.family,
          subcategory: meta.subcategory,
          aliasesJson: meta.aliases,
          specializationsJson: meta.specializations,
          sourceReferencesJson: meta.sourceReferences,
          summary: role.summary,
          dayToDay: role.dayToDay,
          overview: role.overview,
          difficulty: role.difficulty,
          estimatedWeeks: role.estimatedWeeks,
          languagesJson: role.languages,
          frameworksJson: role.frameworks,
          toolsJson: role.tools,
          softSkillsJson: role.softSkills,
          mathRequirementsJson: role.mathRequirements,
          csPrerequisitesJson: role.csPrerequisites,
          industryApplicationsJson: role.industryApplications,
          careerProgressionJson: role.careerProgression,
          relatedRoleSlugsJson: role.relatedRoleSlugs,
          updatedAt: new Date(),
        },
      });
  });

  const allRoles = await db.select().from(careerRoles);
  const roleMap = new Map(allRoles.map((r) => [r.slug, r]));

  const roleSkillRows: Array<{ roleId: string; skillId: string; importance: string }> = [];
  for (const roleSeed of CAREER_ROLES_CATALOG) {
    const roleRow = roleMap.get(roleSeed.slug);
    if (!roleRow) continue;

    for (const skillSlug of roleSeed.coreSkillSlugs) {
      const skillId = skillMap.get(skillSlug);
      if (skillId) {
        roleSkillRows.push({ roleId: roleRow.id, skillId, importance: "core" });
      }
    }
    for (const skillSlug of roleSeed.supportingSkillSlugs) {
      const skillId = skillMap.get(skillSlug);
      if (skillId) {
        roleSkillRows.push({ roleId: roleRow.id, skillId, importance: "supporting" });
      }
    }
  }
  for (let i = 0; i < roleSkillRows.length; i += 500) {
    await db
      .insert(roleSkills)
      .values(roleSkillRows.slice(i, i + 500))
      .onConflictDoNothing();
  }

  console.info("[seed] Step 4/9: Seeding base courses...");
  // 4. Seed Base Reusable Courses (CURRICULUM_CATALOG) with full sub_courses + resources
  let lessonCount = 0;

  for (const seedTrack of CURRICULUM_CATALOG) {
    await db
      .insert(tracks)
      .values({
        slug: seedTrack.slug,
        title: seedTrack.title,
        description: seedTrack.description,
        sortOrder: seedTrack.sortOrder,
        isPublished: true,
      })
      .onConflictDoNothing();

    const [track] = await db
      .select()
      .from(tracks)
      .where(eq(tracks.slug, seedTrack.slug));
    if (!track) continue;

    await runInBatches(seedTrack.courses, 5, async (seedCourse) => {
      const skillSlugs = BASE_COURSE_SKILL_HINTS[seedCourse.slug] ?? [];
      await db
        .insert(courses)
        .values({
          trackId: track.id,
          slug: seedCourse.slug,
          title: seedCourse.title,
          description: seedCourse.description,
          difficulty: seedCourse.difficulty,
          estimatedMinutes: seedCourse.estimatedMinutes,
          skillsCoveredJson: skillSlugs,
          sortOrder: seedCourse.sortOrder,
          status: "published",
          isPublished: true,
        })
        .onConflictDoUpdate({
          target: courses.slug,
          set: {
            title: seedCourse.title,
            description: seedCourse.description,
            difficulty: seedCourse.difficulty,
            estimatedMinutes: seedCourse.estimatedMinutes,
            skillsCoveredJson: skillSlugs,
            status: "published",
            isPublished: true,
          },
        });

      const [course] = await db
        .select()
        .from(courses)
        .where(eq(courses.slug, seedCourse.slug));
      if (!course) return;

      const skillRows = skillSlugs
        .map((sSlug) => skillMap.get(sSlug))
        .filter((id): id is string => Boolean(id))
        .map((skillId) => ({ courseId: course.id, skillId, targetLevel: "intermediate" }));
      if (skillRows.length > 0) {
        await db.insert(courseSkills).values(skillRows).onConflictDoNothing();
      }

      // Guarantee canonical sub-course hierarchy on base courses
      await db
        .insert(subCourses)
        .values({
          courseId: course.id,
          slug: `${seedCourse.slug}-core`,
          title: `${seedCourse.title} Core`,
          description: seedCourse.description,
          sortOrder: 1,
        })
        .onConflictDoNothing();

      const [subCourse] = await db
        .select()
        .from(subCourses)
        .where(
          and(
            eq(subCourses.courseId, course.id),
            eq(subCourses.slug, `${seedCourse.slug}-core`),
          ),
        );

      for (const seedModule of seedCourse.modules) {
        await db
          .insert(modules)
          .values({
            courseId: course.id,
            subCourseId: subCourse?.id ?? null,
            slug: seedModule.slug,
            title: seedModule.title,
            sortOrder: seedModule.sortOrder,
          })
          .onConflictDoNothing();

        const [mod] = await db
          .select()
          .from(modules)
          .where(
            and(
              eq(modules.courseId, course.id),
              eq(modules.slug, seedModule.slug),
            ),
          );
        if (!mod) continue;

        if (!mod.subCourseId && subCourse) {
          await db
            .update(modules)
            .set({ subCourseId: subCourse.id })
            .where(eq(modules.id, mod.id));
        }

        await runInBatches(seedModule.lessons, 4, async (seedLesson) => {
          const enrichedContent = enrichLessonDefaults(
            seedLesson.title,
            seedLesson.content,
          );

          await db
            .insert(topics)
            .values({
              moduleId: mod.id,
              slug: seedLesson.slug,
              title: seedLesson.title,
              sortOrder: seedLesson.sortOrder,
            })
            .onConflictDoNothing();

          const [topic] = await db
            .select()
            .from(topics)
            .where(
              and(eq(topics.moduleId, mod.id), eq(topics.slug, seedLesson.slug)),
            );

          await db
            .insert(lessons)
            .values({
              moduleId: mod.id,
              topicId: topic?.id ?? null,
              slug: seedLesson.slug,
              title: seedLesson.title,
              sortOrder: seedLesson.sortOrder,
            })
            .onConflictDoNothing();

          const [lesson] = await db
            .select()
            .from(lessons)
            .where(
              and(
                eq(lessons.moduleId, mod.id),
                eq(lessons.slug, seedLesson.slug),
              ),
            );
          if (!lesson) return;

          if (!lesson.currentVersionId) {
            const [version] = await db
              .insert(lessonVersions)
              .values({
                lessonId: lesson.id,
                versionNumber: 1,
                isPublished: true,
                contentJson: enrichedContent,
              })
              .onConflictDoNothing()
              .returning();

            if (version) {
              await db
                .update(lessons)
                .set({ currentVersionId: version.id, topicId: topic?.id ?? null })
                .where(eq(lessons.id, lesson.id));
            }
          } else {
            await db
              .update(lessonVersions)
              .set({ contentJson: enrichedContent })
              .where(eq(lessonVersions.id, lesson.currentVersionId));
          }

          const existingResources = await db
            .select()
            .from(lessonResources)
            .where(eq(lessonResources.lessonId, lesson.id));
          if (existingResources.length === 0) {
            await db.insert(lessonResources).values({
              lessonId: lesson.id,
              kind: "exercise",
              title: `Practice Exercise: ${seedLesson.title}`,
              notes: enrichedContent.practiceExercises?.[0] ?? seedLesson.title,
              sortOrder: 1,
            });
          }

          lessonCount += 1;
        });
      }
    });
  }

  console.info("[seed] Step 5/9: Seeding domain shared courses & expansions...");

  // 5. Seed All Domain & Specialized Reusable Courses
  const allExtraCourses = [
    ...EXTRA_REUSABLE_COURSES,
    ...DOMAIN_SPECIFIC_COURSES,
    ...SHARED_CSE_COURSES_PART_1,
    ...SHARED_CSE_COURSES_PART_2,
  ];
  async function upsertCourseSubCourses(
    courseId: string,
    subCourseList: SubCourseSeed[],
  ) {
    for (const sc of subCourseList) {
      await db
        .insert(subCourses)
        .values({
          courseId,
          slug: sc.slug,
          title: sc.title,
          description: sc.description,
          sortOrder: sc.sortOrder,
        })
        .onConflictDoNothing();

      const [subCourse] = await db
        .select()
        .from(subCourses)
        .where(and(eq(subCourses.courseId, courseId), eq(subCourses.slug, sc.slug)));

      for (const m of sc.modules) {
        await db
          .insert(modules)
          .values({
            courseId,
            subCourseId: subCourse?.id ?? null,
            slug: m.slug,
            title: m.title,
            sortOrder: m.sortOrder,
          })
          .onConflictDoNothing();

        const [mod] = await db
          .select()
          .from(modules)
          .where(and(eq(modules.courseId, courseId), eq(modules.slug, m.slug)));
        if (!mod) continue;

        await runInBatches(m.topics, 4, async (t) => {
          const enrichedContent = enrichLessonDefaults(
            t.lesson.title,
            t.lesson.content,
          );

          await db
            .insert(topics)
            .values({
              moduleId: mod.id,
              slug: t.slug,
              title: t.title,
              description: t.description,
              sortOrder: t.sortOrder,
            })
            .onConflictDoNothing();

          const [topic] = await db
            .select()
            .from(topics)
            .where(and(eq(topics.moduleId, mod.id), eq(topics.slug, t.slug)));

          await db
            .insert(lessons)
            .values({
              moduleId: mod.id,
              topicId: topic?.id ?? null,
              slug: t.lesson.slug,
              title: t.lesson.title,
              sortOrder: t.lesson.sortOrder,
            })
            .onConflictDoNothing();

          const [lesson] = await db
            .select()
            .from(lessons)
            .where(and(eq(lessons.moduleId, mod.id), eq(lessons.slug, t.lesson.slug)));
          if (!lesson) return;

          if (!lesson.currentVersionId) {
            const [version] = await db
              .insert(lessonVersions)
              .values({
                lessonId: lesson.id,
                versionNumber: 1,
                isPublished: true,
                contentJson: enrichedContent,
              })
              .onConflictDoNothing()
              .returning();

            if (version) {
              await db
                .update(lessons)
                .set({ currentVersionId: version.id, topicId: topic?.id ?? null })
                .where(eq(lessons.id, lesson.id));
            }
          } else {
            await db
              .update(lessonVersions)
              .set({ contentJson: enrichedContent })
              .where(eq(lessonVersions.id, lesson.currentVersionId));
          }

          const existingResources = await db
            .select()
            .from(lessonResources)
            .where(eq(lessonResources.lessonId, lesson.id));
          if (existingResources.length === 0 && t.lesson.resources.length > 0) {
            await db.insert(lessonResources).values(
              t.lesson.resources.map((res, idx) => ({
                lessonId: lesson.id,
                kind: res.kind,
                title: res.title,
                url: res.url ?? null,
                notes: res.notes ?? null,
                sortOrder: idx + 1,
              })),
            );
          }

          lessonCount += 1;
        });
      }
    }
  }

  await runInBatches(allExtraCourses, 6, async (extra) => {
    await db
      .insert(tracks)
      .values({
        slug: extra.trackSlug,
        title: extra.trackTitle,
        description: extra.trackDescription,
        sortOrder: extra.trackOrder,
        isPublished: true,
      })
      .onConflictDoNothing();

    const [track] = await db
      .select()
      .from(tracks)
      .where(eq(tracks.slug, extra.trackSlug));
    if (!track) return;

    const c = extra.course;
    await db
      .insert(courses)
      .values({
        trackId: track.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        difficulty: c.difficulty,
        estimatedMinutes: c.estimatedMinutes,
        objectivesJson: c.objectives,
        skillsCoveredJson: c.skillsCovered,
        technologiesJson: c.technologies,
        prerequisitesJson: c.prerequisites,
        sortOrder: c.sortOrder,
        status: "published",
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: {
          title: c.title,
          description: c.description,
          objectivesJson: c.objectives,
          skillsCoveredJson: c.skillsCovered,
          technologiesJson: c.technologies,
          prerequisitesJson: c.prerequisites,
          status: "published",
          isPublished: true,
        },
      });

    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.slug, c.slug));
    if (!course) return;

    const extraSkillRows = c.skillsCovered
      .map((sSlug) => skillMap.get(sSlug))
      .filter((id): id is string => Boolean(id))
      .map((skillId) => ({ courseId: course.id, skillId, targetLevel: "intermediate" }));
    if (extraSkillRows.length > 0) {
      await db.insert(courseSkills).values(extraSkillRows).onConflictDoNothing();
    }

    await upsertCourseSubCourses(course.id, c.subCourses);
  });

  // 5b. Seed additional sub-courses, modules, topics & lessons across all canonical shared courses
  const preExpansionCourses = await db.select().from(courses);
  const preExpansionMap = new Map(preExpansionCourses.map((c) => [c.slug, c]));
  await runInBatches(ALL_COURSE_EXPANSIONS, 6, async (expansion) => {
    const course = preExpansionMap.get(expansion.courseSlug);
    if (!course) {
      throw new Error(`Missing target shared course for expansion: ${expansion.courseSlug}`);
    }
    await upsertCourseSubCourses(course.id, expansion.subCourses);
  });

  console.info("[seed] Step 6/9: Building 5-level role curricula & projects...");

  // 6. Seed/Refresh Domain-Tailored 5-Level Curricula reusing canonical shared courses
  const allCourses = await db.select().from(courses);
  const courseMap = new Map(allCourses.map((c) => [c.slug, c]));

  const seededRolesWithSpecs = CAREER_ROLES_CATALOG.flatMap((roleSeed) => {
    const roleRow = roleMap.get(roleSeed.slug);
    if (!roleRow) return [];
    const meta = resolveRoleTaxonomyMetadata(roleSeed);
    const domainCourseDefaults = coursesForTemplateKey(meta.curriculumTemplateKey);
    const levelsSpec =
      roleSeed.curriculumLevels ??
      DEFAULT_LEVEL_TEMPLATES.map((tpl) => ({
        levelNumber: tpl.levelNumber,
        title: tpl.title,
        purpose: tpl.purpose,
        courseSlugs: (domainCourseDefaults[tpl.levelNumber] ?? []).map((slug) => ({
          slug,
          rationale: `Selected for ${roleRow.title} (${tpl.title}).`,
          isRequired: true,
        })),
      }));
    return [{ roleSeed, roleRow, levelsSpec }];
  });

  if (seededRolesWithSpecs.length > 0) {
    await db
      .delete(curricula)
      .where(inArray(curricula.roleId, seededRolesWithSpecs.map((x) => x.roleRow.id)));

    const insertedCurricula = await db
      .insert(curricula)
      .values(
        seededRolesWithSpecs.map(({ roleSeed, roleRow }) => ({
          roleId: roleRow.id,
          version: 1,
          status: "published" as const,
          title: `${roleRow.title} — 5-Level Curriculum`,
          summary: roleSeed.summary,
          estimatedHours: roleSeed.estimatedWeeks * 5,
        })),
      )
      .returning();

    const curriculumByRoleId = new Map(
      insertedCurricula.map((c) => [c.roleId, c.id]),
    );

    const levelInsertValues = seededRolesWithSpecs.flatMap(({ roleRow, levelsSpec }) => {
      const curriculumId = curriculumByRoleId.get(roleRow.id);
      if (!curriculumId) return [];
      return levelsSpec.map((lvl) => ({
        curriculumId,
        levelNumber: lvl.levelNumber,
        title: lvl.title,
        purpose: lvl.purpose,
      }));
    });

    const insertedLevels =
      levelInsertValues.length > 0
        ? await db.insert(curriculumLevels).values(levelInsertValues).returning()
        : [];

    const levelByKey = new Map(
      insertedLevels.map((l) => [`${l.curriculumId}:${l.levelNumber}`, l.id]),
    );

    const courseLinks: Array<{
      levelId: string;
      courseId: string;
      position: number;
      isRequired: boolean;
      rationale: string;
    }> = [];

    for (const { roleRow, levelsSpec } of seededRolesWithSpecs) {
      const curriculumId = curriculumByRoleId.get(roleRow.id);
      if (!curriculumId) continue;
      for (const lvl of levelsSpec) {
        const levelId = levelByKey.get(`${curriculumId}:${lvl.levelNumber}`);
        if (!levelId) continue;
        let pos = 1;
        for (const courseRef of lvl.courseSlugs) {
          const courseRow = courseMap.get(courseRef.slug);
          if (!courseRow) continue;
          courseLinks.push({
            levelId,
            courseId: courseRow.id,
            position: pos++,
            isRequired: courseRef.isRequired ?? true,
            rationale: courseRef.rationale,
          });
        }
      }
    }

    for (let i = 0; i < courseLinks.length; i += 500) {
      await db
        .insert(curriculumCourses)
        .values(courseLinks.slice(i, i + 500))
        .onConflictDoNothing();
    }
  }

  // Safely mark unmapped legacy duplicate courses as archived if unused by progress
  if (LEGACY_DUPLICATE_COURSE_SLUGS.length > 0) {
    await db
      .update(courses)
      .set({ isPublished: false, status: "archived" })
      .where(inArray(courses.slug, LEGACY_DUPLICATE_COURSE_SLUGS));
  }

  // 7. Seed Domain-Specific Project Templates
  await runInBatches(PROJECT_TEMPLATES, 8, (tpl) => {
    const roleRow = roleMap.get(tpl.roleSlug);
    const courseRow = courseMap.get(tpl.courseSlug);

    return db
      .insert(projectTemplates)
      .values({
        slug: tpl.slug,
        title: tpl.title,
        difficulty: tpl.difficulty,
        problemStatement: tpl.problemStatement,
        description: tpl.description,
        outcomesJson: tpl.outcomes,
        technologiesJson: tpl.technologies,
        milestonesJson: tpl.milestones,
        evaluationCriteriaJson: tpl.evaluationCriteria,
        roleId: roleRow?.id ?? null,
        courseId: courseRow?.id ?? null,
      })
      .onConflictDoUpdate({
        target: projectTemplates.slug,
        set: {
          title: tpl.title,
          roleId: roleRow?.id ?? null,
          courseId: courseRow?.id ?? null,
        },
      });
  });

  // 8. Seed Multi-Type Domain & Readiness Assessments
  const allLessonsList = await db.select().from(lessons);
  const lessonBySlug = new Map(allLessonsList.map((l) => [l.slug, l.id]));

  for (const assm of ASSESSMENTS_CATALOG) {
    const linkedCourse = courseMap.get(assm.courseSlug) ?? allCourses[0] ?? null;
    await db
      .insert(assessmentDefinitions)
      .values({
        slug: assm.slug,
        title: assm.title,
        kind: assm.kind,
        courseId: linkedCourse?.id ?? null,
        passingScore: assm.passingScore,
        timeLimitSeconds: assm.timeLimitSeconds,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: assessmentDefinitions.slug,
        set: {
          title: assm.title,
          kind: assm.kind,
          courseId: linkedCourse?.id ?? null,
          passingScore: assm.passingScore,
          timeLimitSeconds: assm.timeLimitSeconds,
          isPublished: true,
        },
      });

    const [def] = await db
      .select()
      .from(assessmentDefinitions)
      .where(eq(assessmentDefinitions.slug, assm.slug));

    if (def) {
      const existingQs = await db
        .select()
        .from(assessmentQuestions)
        .where(eq(assessmentQuestions.assessmentId, def.id));

      if (existingQs.length === 0) {
        await db.insert(assessmentQuestions).values(
          assm.questions.map((qItem, idx) => ({
            assessmentId: def.id,
            questionType: qItem.questionType,
            prompt: qItem.prompt,
            optionsJson: qItem.options,
            correctOptionKey: qItem.correctOptionKey,
            acceptedAnswersJson: qItem.acceptedAnswers ?? null,
            explanation: qItem.explanation,
            relatedLessonId: qItem.relatedLessonSlug
              ? (lessonBySlug.get(qItem.relatedLessonSlug) ?? null)
              : null,
            sortOrder: idx + 1,
          })),
        );
      }
    }
  }

  console.info("[seed] Step 9/9: Verifying 5-level completeness for all roles...");
  // 9. Verify Curriculum Completeness for EVERY role using preloaded tables (fast over WAN & identical logic)
  const [
    currentRoles,
    allCurriculaRows,
    allLevelRows,
    allCourseLinkRows,
    allSubCoursesRows,
    allModuleRows,
    allTopicRows,
    allVersionRows,
    allResourceRows,
    allProjectRows,
    allAssessmentRows,
  ] = await Promise.all([
    db.select().from(careerRoles),
    db.select().from(curricula),
    db.select().from(curriculumLevels),
    db.select().from(curriculumCourses),
    db.select().from(subCourses),
    db.select().from(modules),
    db.select().from(topics),
    db.select().from(lessonVersions),
    db.select().from(lessonResources),
    db.select({ roleId: projectTemplates.roleId, courseId: projectTemplates.courseId }).from(projectTemplates),
    db.select({ courseId: assessmentDefinitions.courseId, isPublished: assessmentDefinitions.isPublished }).from(assessmentDefinitions),
  ]);

  const versionById = new Map(allVersionRows.map((v) => [v.id, v]));
  const resourcesByLessonId = new Map<string, number>();
  for (const r of allResourceRows) {
    resourcesByLessonId.set(r.lessonId, (resourcesByLessonId.get(r.lessonId) ?? 0) + 1);
  }
  const topicsByModuleId = new Map<string, number>();
  for (const t of allTopicRows) {
    topicsByModuleId.set(t.moduleId, (topicsByModuleId.get(t.moduleId) ?? 0) + 1);
  }
  const lessonsByModuleId = new Map<string, typeof allLessonsList>();
  for (const l of allLessonsList) {
    const arr = lessonsByModuleId.get(l.moduleId) ?? [];
    arr.push(l);
    lessonsByModuleId.set(l.moduleId, arr);
  }
  const subCoursesCountByCourse = new Map<string, number>();
  for (const sc of allSubCoursesRows) {
    subCoursesCountByCourse.set(sc.courseId, (subCoursesCountByCourse.get(sc.courseId) ?? 0) + 1);
  }
  const modulesByCourse = new Map<string, typeof allModuleRows>();
  for (const m of allModuleRows) {
    const arr = modulesByCourse.get(m.courseId) ?? [];
    arr.push(m);
    modulesByCourse.set(m.courseId, arr);
  }

  const courseStatsById = new Map<
    string,
    {
      slug: string;
      subCoursesCount: number;
      modulesCount: number;
      topicsCount: number;
      publishedLessonsCount: number;
      resourcesCount: number;
      allLessonsHaveKnowledgeCheck: boolean;
    }
  >();
  for (const c of allCourses) {
    const cMods = modulesByCourse.get(c.id) ?? [];
    let topicsCount = 0;
    let publishedLessonsCount = 0;
    let resourcesCount = 0;
    let allLessonsHaveKnowledgeCheck = true;

    for (const m of cMods) {
      topicsCount += topicsByModuleId.get(m.id) ?? 0;
      for (const l of lessonsByModuleId.get(m.id) ?? []) {
        const ver = l.currentVersionId ? versionById.get(l.currentVersionId) : undefined;
        if (ver?.isPublished) {
          publishedLessonsCount += 1;
          resourcesCount += resourcesByLessonId.get(l.id) ?? 0;
          const qc = (ver.contentJson as LessonContentPayload | null)?.knowledgeCheck ?? [];
          if (qc.length < 5) {
            allLessonsHaveKnowledgeCheck = false;
          }
        }
      }
    }

    courseStatsById.set(c.id, {
      slug: c.slug,
      subCoursesCount: subCoursesCountByCourse.get(c.id) ?? 0,
      modulesCount: cMods.length,
      topicsCount,
      publishedLessonsCount,
      resourcesCount,
      allLessonsHaveKnowledgeCheck: publishedLessonsCount > 0 && allLessonsHaveKnowledgeCheck,
    });
  }

  const curriculaByRole = new Map<string, typeof allCurriculaRows>();
  for (const cur of allCurriculaRows) {
    const arr = curriculaByRole.get(cur.roleId) ?? [];
    arr.push(cur);
    curriculaByRole.set(cur.roleId, arr);
  }
  const levelsByCurriculum = new Map<string, typeof allLevelRows>();
  for (const lvl of allLevelRows) {
    const arr = levelsByCurriculum.get(lvl.curriculumId) ?? [];
    arr.push(lvl);
    levelsByCurriculum.set(lvl.curriculumId, arr);
  }
  const courseIdsByLevel = new Map<string, string[]>();
  for (const link of allCourseLinkRows) {
    const arr = courseIdsByLevel.get(link.levelId) ?? [];
    arr.push(link.courseId);
    courseIdsByLevel.set(link.levelId, arr);
  }

  const roleHasDirectProject = new Set(allProjectRows.map((p) => p.roleId).filter(Boolean));
  const courseIdsWithProject = new Set(allProjectRows.map((p) => p.courseId).filter(Boolean));
  const publishedAssessmentsCount = allAssessmentRows.filter((a) => a.isPublished).length;
  const courseIdsWithAssessment = new Set(
    allAssessmentRows.filter((a) => a.isPublished && a.courseId).map((a) => a.courseId!),
  );

  const completeIds: string[] = [];
  const incompleteList: Array<{ roleId: string; coverageStatus: "complete" | "awaiting_review" | "awaiting_research" }> = [];

  for (const roleRow of currentRoles) {
    const roleCurricula = curriculaByRole.get(roleRow.id) ?? [];
    const activeCur = roleCurricula.find((c) => c.status === "published") ?? roleCurricula[0];
    if (!activeCur) {
      incompleteList.push({ roleId: roleRow.id, coverageStatus: "awaiting_research" });
      continue;
    }

    const curLevels = levelsByCurriculum.get(activeCur.id) ?? [];
    const mappedCourseIds: string[] = [];
    const levelsInput = curLevels.map((lvl) => {
      const cIds = courseIdsByLevel.get(lvl.id) ?? [];
      mappedCourseIds.push(...cIds);
      return {
        levelNumber: lvl.levelNumber,
        courses: cIds
          .map((id) => courseStatsById.get(id))
          .filter((x): x is NonNullable<typeof x> => Boolean(x)),
      };
    });

    const hasProjectTemplate =
      roleHasDirectProject.has(roleRow.id) ||
      mappedCourseIds.some((id) => courseIdsWithProject.has(id));
    const hasPublishedAssessment =
      publishedAssessmentsCount > 0 ||
      mappedCourseIds.some((id) => courseIdsWithAssessment.has(id));

    const check = validateCurriculumHierarchyCompleteness({
      levels: levelsInput,
      hasProjectTemplate,
      hasPublishedAssessment,
    });

    if (check.isComplete) {
      completeIds.push(roleRow.id);
    } else {
      incompleteList.push({ roleId: roleRow.id, coverageStatus: check.coverageStatus });
    }
  }

  // Also ensure evaluateRoleCurriculumCompleteness stays imported/consistent if used for spot audit
  if (completeIds[0]) {
    const spotCheck = await evaluateRoleCurriculumCompleteness(completeIds[0]);
    if (!spotCheck.isComplete) {
      throw new Error(`Spot completeness check mismatch on role ${completeIds[0]}`);
    }
  }

  if (completeIds.length > 0) {
    await db
      .update(careerRoles)
      .set({
        coverageStatus: "complete",
        reviewStatus: "published",
        lastReviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(inArray(careerRoles.id, completeIds));
  }

  if (incompleteList.length > 0) {
    await runInBatches(incompleteList, 8, ({ roleId, coverageStatus }) =>
      db
        .update(careerRoles)
        .set({
          coverageStatus,
          reviewStatus: "under_review",
          updatedAt: new Date(),
        })
        .where(eq(careerRoles.id, roleId)),
    );
  }

  const verifiedCompleteRoles = completeIds.length;
  const incompleteRoles = incompleteList.length;

  console.log(
    `CampusGrow seed completed (${TAXONOMY_35_DOMAINS.length} domains, ${currentRoles.length} roles [${verifiedCompleteRoles} verified complete, ${incompleteRoles} awaiting], ${SKILLS_CATALOG.length} skills, ${lessonCount} published lessons, ${PROJECT_TEMPLATES.length} projects, ${ASSESSMENTS_CATALOG.length} assessments).`,
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

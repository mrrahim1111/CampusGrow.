import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { generateCurriculumDraftWithOllama } from "@/server/ai/ollama";
import { callGeminiProvider } from "@/server/ai/providers";
import { evaluateRoleCurriculumCompleteness } from "./curriculum-engine";
import { getDb } from "@/server/db";
import {
  assessmentDefinitions,
  auditEvents,
  careerCategories,
  careerDomains,
  careerRoles,
  courses,
  curricula,
  curriculumCourses,
  curriculumGenerationJobs,
  curriculumLevels,
  lessons,
  projectTemplates,
  tracks,
} from "@/server/db/schema";

const adminCreateRoleSchema = z.object({
  domainSlug: z.string().min(1),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(120),
  family: z.string().min(2).max(100),
  summary: z.string().min(10).max(1000),
  dayToDay: z.string().min(10).max(1000),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  estimatedWeeks: z.number().int().min(4).max(104).default(20),
});

const adminCreateCourseSchema = z.object({
  trackSlug: z.string().min(1),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(160),
  description: z.string().min(10).max(2000),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  estimatedMinutes: z.number().int().min(15).max(1200).default(90),
  status: z.enum(["draft", "review", "published", "archived"]).default("draft"),
});

export async function getAdminOverview() {
  const db = getDb();
  const [
    domains,
    categories,
    roles,
    courseList,
    lessonList,
    projectList,
    assessmentList,
    curriculaList,
    jobs,
    recentAudits,
  ] = await Promise.all([
    db.select().from(careerDomains),
    db.select().from(careerCategories),
    db.select().from(careerRoles),
    db.select().from(courses),
    db.select().from(lessons),
    db.select().from(projectTemplates),
    db.select().from(assessmentDefinitions),
    db.select().from(curricula).orderBy(desc(curricula.updatedAt)),
    db
      .select()
      .from(curriculumGenerationJobs)
      .orderBy(desc(curriculumGenerationJobs.createdAt))
      .limit(20),
    db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(20),
  ]);

  const publishedRoleIds = new Set(
    curriculaList.filter((c) => c.status === "published").map((c) => c.roleId),
  );

  return {
    stats: {
      domainsCount: domains.length,
      categoriesCount: categories.length,
      rolesCount: roles.length,
      rolesWithCompleteProfiles: roles.filter(
        (r) => r.coverageStatus === "complete",
      ).length,
      rolesWithFiveLevelCurricula: publishedRoleIds.size,
      coursesCount: courseList.length,
      lessonsCount: lessonList.length,
      projectsCount: projectList.length,
      assessmentsCount: assessmentList.length,
      curriculaCount: curriculaList.length,
      rolesAwaitingResearch: roles.filter(
        (r) => r.coverageStatus === "awaiting_research",
      ).length,
      rolesAwaitingReview: roles.filter(
        (r) =>
          r.reviewStatus === "under_review" ||
          r.coverageStatus === "awaiting_review",
      ).length,
    },
    domains,
    roles,
    courses: courseList,
    curricula: curriculaList,
    generationJobs: jobs,
    recentAudits,
  };
}

export async function adminCreateRole(actorUserId: string, input: unknown) {
  const parsed = adminCreateRoleSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid role payload.",
      400,
    );
  }

  const db = getDb();
  const [domain] = await db
    .select()
    .from(careerDomains)
    .where(eq(careerDomains.slug, parsed.data.domainSlug));

  if (!domain) {
    throw new AppError("NOT_FOUND", "Career domain not found.", 404);
  }

  const [created] = await db
    .insert(careerRoles)
    .values({
      domainId: domain.id,
      slug: parsed.data.slug,
      title: parsed.data.title,
      family: parsed.data.family,
      summary: parsed.data.summary,
      dayToDay: parsed.data.dayToDay,
      difficulty: parsed.data.difficulty,
      estimatedWeeks: parsed.data.estimatedWeeks,
      reviewStatus: "draft",
      coverageStatus: "awaiting_review",
      isActive: true,
    })
    .returning();

  await db.insert(auditEvents).values({
    actorUserId,
    action: "admin.role.create",
    targetType: "career_role",
    targetId: created!.id,
    metadataJson: { slug: created!.slug },
  });

  return created!;
}

export async function adminCreateCourse(actorUserId: string, input: unknown) {
  const parsed = adminCreateCourseSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid course payload.",
      400,
    );
  }

  const db = getDb();
  const [track] = await db
    .select()
    .from(tracks)
    .where(eq(tracks.slug, parsed.data.trackSlug));

  if (!track) {
    throw new AppError("NOT_FOUND", "Track not found.", 404);
  }

  const [created] = await db
    .insert(courses)
    .values({
      trackId: track.id,
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      difficulty: parsed.data.difficulty,
      estimatedMinutes: parsed.data.estimatedMinutes,
      status: parsed.data.status,
      isPublished: parsed.data.status === "published",
    })
    .returning();

  await db.insert(auditEvents).values({
    actorUserId,
    action: "admin.course.create",
    targetType: "course",
    targetId: created!.id,
    metadataJson: { slug: created!.slug, status: created!.status },
  });

  return created!;
}

export async function adminGenerateCurriculumDraft(
  actorUserId: string,
  roleSlug: string,
) {
  const db = getDb();
  const [role] = await db
    .select()
    .from(careerRoles)
    .where(eq(careerRoles.slug, roleSlug));

  if (!role) {
    throw new AppError("NOT_FOUND", "Career role not found.", 404);
  }

  const availableCourses = await db.select().from(courses);
  const availableSlugs = availableCourses.map((c) => c.slug);

  const geminiKey = getServerEnv().GEMINI_API_KEY?.trim();

  const [job] = await db
    .insert(curriculumGenerationJobs)
    .values({
      roleId: role.id,
      actorUserId,
      status: "running",
      modelName: geminiKey
        ? getServerEnv().GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
        : process.env.OLLAMA_MODEL ?? "llama3.1:8b",
    })
    .returning();

  try {
    let modelName = "";
    let draft: {
      title: string;
      summary: string;
      estimatedHours: number;
      levels: Array<{
        levelNumber: number;
        title: string;
        purpose: string;
        recommendedCourseSlugs: string[];
      }>;
    };

    if (geminiKey) {
      const gemRes = await callGeminiProvider(geminiKey, {
        systemInstruction:
          "You are a Computer Science curriculum architect. Return ONLY valid raw JSON.",
        messages: [
          {
            role: "user",
            content: `Create a 5-level curriculum draft for role "${role.title}".
Summary: ${role.summary}
Select course slugs strictly from this catalog: ${availableSlugs.slice(0, 60).join(", ")}.
JSON format: {"title":"...","summary":"...","estimatedHours":120,"levels":[{"levelNumber":1,"title":"Foundations","purpose":"...","recommendedCourseSlugs":["..."]}, ...1..5]}`,
          },
        ],
        jsonMode: true,
        temperature: 0.2,
      });
      const parsed = JSON.parse(
        gemRes.text.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim(),
      ) as typeof draft;
      modelName = gemRes.modelId;
      draft = parsed;
    } else {
      const fallback = await generateCurriculumDraftWithOllama({
        roleTitle: role.title,
        roleSummary: role.summary,
        availableCourseSlugs: availableSlugs,
      });
      modelName = fallback.modelName;
      draft = fallback.draft;
    }

    const [draftCurriculum] = await db
      .insert(curricula)
      .values({
        roleId: role.id,
        version: Date.now() % 100000,
        status: "draft",
        title: draft.title,
        summary: draft.summary,
        estimatedHours: draft.estimatedHours,
      })
      .returning();

    const courseBySlug = new Map(availableCourses.map((c) => [c.slug, c]));
    for (const lvl of draft.levels) {
      const [levelRow] = await db
        .insert(curriculumLevels)
        .values({
          curriculumId: draftCurriculum!.id,
          levelNumber: lvl.levelNumber,
          title: lvl.title,
          purpose: lvl.purpose,
        })
        .returning();

      let pos = 1;
      for (const cSlug of lvl.recommendedCourseSlugs) {
        const courseRow = courseBySlug.get(cSlug);
        if (!courseRow) continue;
        await db
          .insert(curriculumCourses)
          .values({
            levelId: levelRow!.id,
            courseId: courseRow.id,
            position: pos++,
            isRequired: true,
            rationale: "AI-suggested from reusable library (pending review).",
          })
          .onConflictDoNothing();
      }
    }

    await db
      .update(curriculumGenerationJobs)
      .set({
        status: "draft_ready",
        modelName,
        draftJson: draft as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(curriculumGenerationJobs.id, job!.id));

    await db.insert(auditEvents).values({
      actorUserId,
      action: "admin.curriculum.generate",
      targetType: "curriculum",
      targetId: draftCurriculum!.id,
      metadataJson: { roleSlug, modelName },
    });

    return { jobId: job!.id, curriculum: draftCurriculum!, draft };
  } catch (err) {
    await db
      .update(curriculumGenerationJobs)
      .set({
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Generation failed",
        updatedAt: new Date(),
      })
      .where(eq(curriculumGenerationJobs.id, job!.id));
    throw err;
  }
}

export async function adminBatchGenerateDrafts(
  actorUserId: string,
  roleSlugs: string[],
) {
  const limited = roleSlugs.slice(0, 5);
  const results: Array<{ roleSlug: string; status: "draft_ready" | "failed"; error?: string }> = [];

  for (const slug of limited) {
    try {
      await adminGenerateCurriculumDraft(actorUserId, slug);
      results.push({ roleSlug: slug, status: "draft_ready" });
    } catch (err) {
      results.push({
        roleSlug: slug,
        status: "failed",
        error: err instanceof Error ? err.message : "Generation failed",
      });
    }
  }

  return results;
}

export async function adminTransitionCurriculumStatus(
  actorUserId: string,
  curriculumId: string,
  nextStatus: "draft" | "under_review" | "approved" | "published" | "archived",
) {
  const db = getDb();
  const [target] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, curriculumId));

  if (!target) {
    throw new AppError("NOT_FOUND", "Curriculum not found.", 404);
  }

  if (nextStatus === "published") {
    await db.transaction(async (tx) => {
      await tx
        .update(curricula)
        .set({ status: "archived", updatedAt: new Date() })
        .where(eq(curricula.roleId, target.roleId));

      await tx
        .update(curricula)
        .set({ status: "published", updatedAt: new Date() })
        .where(eq(curricula.id, curriculumId));
    });

    const completeness = await evaluateRoleCurriculumCompleteness(target.roleId);
    if (!completeness.isComplete) {
      // Revert to under_review so incomplete curricula cannot masquerade as complete
      await db
        .update(curricula)
        .set({ status: "under_review", updatedAt: new Date() })
        .where(eq(curricula.id, curriculumId));
      await db
        .update(careerRoles)
        .set({
          coverageStatus: completeness.coverageStatus,
          reviewStatus: "under_review",
          updatedAt: new Date(),
        })
        .where(eq(careerRoles.id, target.roleId));

      throw new AppError(
        "CONFLICT",
        `Curriculum cannot be published until all 5 levels, courses, modules, topics, and lessons are complete: ${completeness.missingRequirements.slice(0, 3).join("; ")}`,
        409,
      );
    }

    await db
      .update(careerRoles)
      .set({
        coverageStatus: "complete",
        reviewStatus: "published",
        lastReviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(careerRoles.id, target.roleId));
  } else {
    await db
      .update(curricula)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(curricula.id, curriculumId));
  }

  await db.insert(auditEvents).values({
    actorUserId,
    action: `admin.curriculum.${nextStatus}`,
    targetType: "curriculum",
    targetId: curriculumId,
  });

  return { id: curriculumId, status: nextStatus };
}

export async function adminPublishCurriculum(
  actorUserId: string,
  curriculumId: string,
) {
  const res = await adminTransitionCurriculumStatus(
    actorUserId,
    curriculumId,
    "published",
  );
  return { publishedId: res.id };
}

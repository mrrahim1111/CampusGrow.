import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  careerRoles,
  courses,
  curricula,
  curriculumCourses,
  curriculumLevels,
  learningRoadmaps,
  onboardingResponses,
  roadmapItems,
  roleDiscoveryResults,
  roleSkills,
  skills,
  userRoleSelections,
  type RoleSuggestionItem,
} from "@/server/db/schema";

export async function listActiveRolesWithSkills() {
  const db = getDb();
  const roles = await db
    .select()
    .from(careerRoles)
    .where(eq(careerRoles.isActive, true));

  const skillRows = await db
    .select({
      roleId: roleSkills.roleId,
      importance: roleSkills.importance,
      skillSlug: skills.slug,
      skillName: skills.name,
      category: skills.category,
    })
    .from(roleSkills)
    .innerJoin(skills, eq(roleSkills.skillId, skills.id));

  const skillsByRole = new Map<
    string,
    Array<{ slug: string; name: string; category: string; importance: string }>
  >();

  for (const row of skillRows) {
    const list = skillsByRole.get(row.roleId) ?? [];
    list.push({
      slug: row.skillSlug,
      name: row.skillName,
      category: row.category,
      importance: row.importance,
    });
    skillsByRole.set(row.roleId, list);
  }

  return roles.map((role) => ({
    ...role,
    skills: skillsByRole.get(role.id) ?? [],
  }));
}

export async function findRoleBySlug(slug: string) {
  const db = getDb();
  const [role] = await db
    .select()
    .from(careerRoles)
    .where(and(eq(careerRoles.slug, slug), eq(careerRoles.isActive, true)));
  return role ?? null;
}

export async function saveDiscoverySession(data: {
  userId: string;
  interests: string[];
  goals: string[];
  discoveryAnswers: Record<string, unknown> | null;
  consentToRetain: boolean;
  suggestions: RoleSuggestionItem[];
}) {
  const db = getDb();
  const now = new Date();
  const [response] = await db
    .insert(onboardingResponses)
    .values({
      userId: data.userId,
      interestsJson: data.interests,
      goalsJson: data.goals,
      discoveryAnswersJson: data.consentToRetain ? data.discoveryAnswers : null,
      consentToRetain: data.consentToRetain,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const [discovery] = await db
    .insert(roleDiscoveryResults)
    .values({
      userId: data.userId,
      onboardingResponseId: response?.id ?? null,
      suggestionsJson: data.suggestions,
      createdAt: now,
    })
    .returning();

  return discovery!;
}

export async function switchUserActiveRole(data: {
  userId: string;
  roleId: string;
  selectionSource: "direct" | "discovery";
}) {
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(userRoleSelections)
      .set({ isActive: false, deactivatedAt: now })
      .where(
        and(
          eq(userRoleSelections.userId, data.userId),
          eq(userRoleSelections.isActive, true),
        ),
      );

    await tx.insert(userRoleSelections).values({
      userId: data.userId,
      roleId: data.roleId,
      selectionSource: data.selectionSource,
      isActive: true,
      selectedAt: now,
    });

    await tx
      .update(learningRoadmaps)
      .set({ status: "archived", updatedAt: now })
      .where(
        and(
          eq(learningRoadmaps.userId, data.userId),
          eq(learningRoadmaps.status, "active"),
        ),
      );
  });
}

export async function createPersonalizedRoadmap(data: {
  userId: string;
  roleId: string;
  roleTitle: string;
}) {
  const db = getDb();
  const [roadmap] = await db
    .insert(learningRoadmaps)
    .values({
      userId: data.userId,
      roleId: data.roleId,
      title: `${data.roleTitle} Roadmap`,
      status: "active",
    })
    .returning();

  if (!roadmap) {
    throw new Error("Could not create roadmap.");
  }

  const [publishedCurriculum] = await db
    .select()
    .from(curricula)
    .where(and(eq(curricula.roleId, data.roleId), eq(curricula.status, "published")))
    .limit(1);

  if (publishedCurriculum) {
    const levels = await db
      .select()
      .from(curriculumLevels)
      .where(eq(curriculumLevels.curriculumId, publishedCurriculum.id))
      .orderBy(asc(curriculumLevels.levelNumber));

    const levelIds = levels.map((l) => l.id);
    const levelMap = new Map(levels.map((l) => [l.id, l.levelNumber]));

    const levelCourses =
      levelIds.length > 0
        ? await db
            .select()
            .from(curriculumCourses)
            .where(inArray(curriculumCourses.levelId, levelIds))
            .orderBy(asc(curriculumCourses.position))
        : [];

    const stageForLevel = (lvlNum: number) => {
      if (lvlNum === 1) return "foundation" as const;
      if (lvlNum === 2) return "core" as const;
      if (lvlNum === 5) return "checkpoint" as const;
      return "role_specific" as const;
    };

    const sorted = levelCourses.sort((a, b) => {
      const la = levelMap.get(a.levelId) ?? 1;
      const lb = levelMap.get(b.levelId) ?? 1;
      if (la !== lb) return la - lb;
      return a.position - b.position;
    });

    if (sorted.length > 0) {
      await db.insert(roadmapItems).values(
        sorted.map((lc, idx) => ({
          roadmapId: roadmap.id,
          itemType: "course" as const,
          targetId: lc.courseId,
          stage: stageForLevel(levelMap.get(lc.levelId) ?? 1),
          position: idx + 1,
          rationale:
            lc.rationale ||
            `Level ${levelMap.get(lc.levelId) ?? 1} course for ${data.roleTitle}.`,
          isRequired: lc.isRequired,
        })),
      );
      return roadmap;
    }
  }

  const publishedCourses = await db
    .select()
    .from(courses)
    .where(eq(courses.isPublished, true));

  if (publishedCourses.length > 0) {
    const items = publishedCourses.map((course, idx) => ({
      roadmapId: roadmap.id,
      itemType: "course" as const,
      targetId: course.id,
      stage: idx === 0 ? ("foundation" as const) : ("core" as const),
      position: idx + 1,
      rationale: `Core foundation course supporting ${data.roleTitle}.`,
      isRequired: true,
    }));
    await db.insert(roadmapItems).values(items);
  }

  return roadmap;
}

export async function getActiveRoadmapForUser(userId: string) {
  const db = getDb();
  const [roadmap] = await db
    .select({
      id: learningRoadmaps.id,
      title: learningRoadmaps.title,
      status: learningRoadmaps.status,
      roleId: learningRoadmaps.roleId,
      roleSlug: careerRoles.slug,
      roleTitle: careerRoles.title,
      updatedAt: learningRoadmaps.updatedAt,
    })
    .from(learningRoadmaps)
    .innerJoin(careerRoles, eq(learningRoadmaps.roleId, careerRoles.id))
    .where(
      and(
        eq(learningRoadmaps.userId, userId),
        eq(learningRoadmaps.status, "active"),
      ),
    )
    .orderBy(desc(learningRoadmaps.updatedAt))
    .limit(1);

  if (!roadmap) {
    return null;
  }

  const items = await db
    .select()
    .from(roadmapItems)
    .where(eq(roadmapItems.roadmapId, roadmap.id));

  return {
    ...roadmap,
    items: items.sort((a, b) => a.position - b.position),
  };
}

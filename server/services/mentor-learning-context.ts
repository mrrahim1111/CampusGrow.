import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { listUserLessonProgress } from "@/server/db/repositories/learning-repository";
import { findProfileByUserId } from "@/server/db/repositories/profile-repository";
import { listUserProjects } from "@/server/db/repositories/project-repository";
import { lessons, skillProgress, skills } from "@/server/db/schema";
import { getStudentRoadmap } from "./career-service";

export interface StudentLearningContextSnapshot {
  roleTitle: string | null;
  branch: string | null;
  yearOfStudy: number | null;
  completedLessonsCount: number;
  currentStepTitle: string | null;
  topSkills: Array<{ name: string; proficiency: string }>;
  recentProjectsCount: number;
  summaryLine: string;
}

export async function getStudentLearningContext(
  userId: string,
): Promise<StudentLearningContextSnapshot> {
  const db = getDb();
  const [profile, roadmap, progressRows, userSkills, projects] =
    await Promise.all([
      findProfileByUserId(userId),
      getStudentRoadmap(userId).catch(() => null),
      listUserLessonProgress(userId).catch(() => []),
      db
        .select({
          name: skills.name,
          proficiency: skillProgress.proficiency,
        })
        .from(skillProgress)
        .innerJoin(skills, eq(skillProgress.skillId, skills.id))
        .where(eq(skillProgress.userId, userId))
        .limit(8)
        .catch(() => []),
      listUserProjects(userId).catch(() => []),
    ]);

  const completedRows = progressRows.filter((p) => p.status === "completed");
  const completedIds = new Set(completedRows.map((p) => p.lessonId));

  let currentStepTitle: string | null = null;
  if (completedRows[0]?.lessonId) {
    const [latestLesson] = await db
      .select({ title: lessons.title })
      .from(lessons)
      .where(eq(lessons.id, completedRows[0].lessonId))
      .catch(() => []);
    currentStepTitle = latestLesson?.title ?? null;
  }
  if (!currentStepTitle && roadmap?.items?.length) {
    const firstItem = roadmap.items[0];
    currentStepTitle = firstItem ? `${firstItem.stage}: ${firstItem.rationale.slice(0, 60)}` : null;
  }

  const branch = profile?.branch ?? null;
  const yearOfStudy = profile?.yearOfStudy ?? null;
  const roleTitle = roadmap?.roleTitle ?? null;

  const summaryParts = [
    branch ? branch : "Computer Science",
    roleTitle ? roleTitle : "Exploring Tech Careers",
  ];
  if (completedIds.size > 0) {
    summaryParts.push(`${completedIds.size} lessons done`);
  }

  return {
    roleTitle,
    branch,
    yearOfStudy,
    completedLessonsCount: completedIds.size,
    currentStepTitle,
    topSkills: userSkills.slice(0, 6),
    recentProjectsCount: projects.length,
    summaryLine: summaryParts.join(" • "),
  };
}

export function formatLearningContextPrompt(
  ctx: StudentLearningContextSnapshot,
): string {
  const lines = [
    "Student Learning Context (verified from CampusGrow):",
    ctx.roleTitle
      ? `- Target Career Role: ${ctx.roleTitle}`
      : "- Target Career Role: Not yet selected (exploring)",
  ];
  if (ctx.branch) {
    lines.push(
      `- Academic Background: ${ctx.branch}${ctx.yearOfStudy ? ` (Year ${ctx.yearOfStudy})` : ""}`,
    );
  }
  lines.push(`- Completed Lessons: ${ctx.completedLessonsCount}`);
  if (ctx.currentStepTitle) {
    lines.push(`- Current Roadmap Focus: ${ctx.currentStepTitle}`);
  }
  if (ctx.topSkills.length > 0) {
    lines.push(
      `- Tracked Skills: ${ctx.topSkills
        .map((s) => `${s.name} (${s.proficiency})`)
        .join(", ")}`,
    );
  }
  if (ctx.recentProjectsCount > 0) {
    lines.push(`- Project Hub Workspaces: ${ctx.recentProjectsCount} saved`);
  }
  lines.push(
    "Only reference this learning data when relevant to the student's question. Never invent unrecorded progress, and never restrict general-purpose questions.",
  );
  return lines.join("\n");
}

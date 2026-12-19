import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  assessmentDefinitions,
  courses,
  lessons,
  modules,
  quizAttempts,
} from "@/server/db/schema";
import { listUserAssessmentAttempts } from "@/server/db/repositories/assessment-repository";
import { handleApiRoute } from "@/server/http/handler";
import { getStudentRoadmap } from "@/server/services/career-service";
import { getStudentProgress } from "@/server/services/learning-service";
import { getStudentProfile } from "@/server/services/profile-service";

function calculateUtcDayStreak(timestamps: Date[]): number {
  if (timestamps.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(timestamps.map((d) => d.toISOString().slice(0, 10))),
  ).sort((a, b) => (a > b ? -1 : 1));

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000)
    .toISOString()
    .slice(0, 10);

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(`${uniqueDays[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${uniqueDays[i]}T00:00:00Z`).getTime();
    if (prev - curr === 86_400_000) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const db = getDb();

    const [
      profile,
      roadmap,
      progress,
      assessmentAttempts,
      quizRows,
      publishedCourses,
      allLessons,
      publishedAssessments,
    ] = await Promise.all([
      getStudentProfile(session.user.id, session.user.email),
      getStudentRoadmap(session.user.id),
      getStudentProgress(session.user.id),
      listUserAssessmentAttempts(session.user.id),
      db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.userId, session.user.id)),
      db
        .select()
        .from(courses)
        .where(eq(courses.isPublished, true))
        .orderBy(asc(courses.sortOrder)),
      db
        .select({
          id: lessons.id,
          title: lessons.title,
          slug: lessons.slug,
          sortOrder: lessons.sortOrder,
          moduleSortOrder: modules.sortOrder,
          courseId: courses.id,
        })
        .from(lessons)
        .innerJoin(modules, eq(lessons.moduleId, modules.id))
        .innerJoin(courses, eq(modules.courseId, courses.id))
        .where(eq(courses.isPublished, true))
        .orderBy(asc(courses.sortOrder), asc(modules.sortOrder), asc(lessons.sortOrder)),
      db
        .select({
          id: assessmentDefinitions.id,
          title: assessmentDefinitions.title,
          kind: assessmentDefinitions.kind,
          passingScore: assessmentDefinitions.passingScore,
          timeLimitSeconds: assessmentDefinitions.timeLimitSeconds,
        })
        .from(assessmentDefinitions)
        .where(eq(assessmentDefinitions.isPublished, true))
        .limit(1),
    ]);

    const roadmapCourseOrder = new Map<string, number>();
    for (const item of roadmap?.items ?? []) {
      if (item.itemType === "course" && !roadmapCourseOrder.has(item.targetId)) {
        roadmapCourseOrder.set(item.targetId, item.position);
      }
    }
    const roadmapCourseIds = new Set(roadmapCourseOrder.keys());

    const roadmapLessons =
      roadmapCourseIds.size > 0
        ? allLessons
            .filter((l) => roadmapCourseIds.has(l.courseId))
            .sort((a, b) => {
              const courseDiff =
                (roadmapCourseOrder.get(a.courseId) ?? 999) -
                (roadmapCourseOrder.get(b.courseId) ?? 999);
              if (courseDiff !== 0) return courseDiff;
              const modDiff = a.moduleSortOrder - b.moduleSortOrder;
              if (modDiff !== 0) return modDiff;
              return a.sortOrder - b.sortOrder;
            })
        : [];

    const completedIds = new Set(
      progress.filter((p) => p.status === "completed").map((p) => p.lessonId),
    );
    const scopedLessons = roadmapLessons.length > 0 ? roadmapLessons : allLessons;
    const completedScopedCount = scopedLessons.filter((l) =>
      completedIds.has(l.id),
    ).length;

    const completedLessons = progress.filter(
      (p) => p.status === "completed",
    ).length;
    const inProgressLessons = progress.filter(
      (p) => p.status === "in_progress",
    ).length;
    const passedQuizzes = quizRows.filter((q) => q.passed).length;

    const totalLessonsCount = Math.max(scopedLessons.length, 1);
    const overallProgressPercent =
      completedScopedCount === 0
        ? 0
        : Math.min(100, Math.round((completedScopedCount / totalLessonsCount) * 100));

    // Honest points derived from real completed work
    const cgPoints =
      completedLessons * 20 + passedQuizzes * 10 + assessmentAttempts.length * 25;

    const activityDates: Date[] = [
      ...progress.map((p) => p.updatedAt),
      ...quizRows.map((q) => q.createdAt),
      ...assessmentAttempts.map((a) => a.startedAt),
    ];
    const streakDays = calculateUtcDayStreak(activityDates);

    const recommendedCourse =
      publishedCourses.find((c) => roadmapCourseIds.has(c.id)) ??
      publishedCourses[0] ??
      null;

    const inProgressRow =
      progress.find(
        (p) =>
          p.status === "in_progress" &&
          (roadmapLessons.length === 0 ||
            roadmapLessons.some((l) => l.id === p.lessonId)),
      ) ?? progress.find((p) => p.status === "in_progress");

    const nextLesson =
      (inProgressRow
        ? scopedLessons.find((l) => l.id === inProgressRow.lessonId) ??
          allLessons.find((l) => l.id === inProgressRow.lessonId)
        : undefined) ??
      scopedLessons.find((l) => !completedIds.has(l.id)) ??
      scopedLessons[0] ??
      null;

    const recommendedAssessment = publishedAssessments[0] ?? null;

    return NextResponse.json({
      account: {
        name: session.user.name,
        email: session.user.email,
      },
      profile,
      roadmap,
      stats: {
        overallProgressPercent,
        coursesCount:
          roadmapCourseIds.size > 0
            ? roadmapCourseIds.size
            : publishedCourses.length,
        cgPoints,
        streakDays,
        completedLessons,
        inProgressLessons,
        assessmentAttemptsCount: assessmentAttempts.length,
      },
      nextUp: nextLesson
        ? {
            lessonId: nextLesson.id,
            title: nextLesson.title,
          }
        : null,
      recommendedCourse: recommendedCourse
        ? {
            id: recommendedCourse.id,
            slug: recommendedCourse.slug,
            title: recommendedCourse.title,
            description: recommendedCourse.description,
            difficulty: recommendedCourse.difficulty,
            estimatedMinutes: recommendedCourse.estimatedMinutes,
          }
        : null,
      recommendedAssessment: recommendedAssessment
        ? {
            id: recommendedAssessment.id,
            title: recommendedAssessment.title,
            kind: recommendedAssessment.kind,
            passingScore: recommendedAssessment.passingScore,
            timeLimitSeconds: recommendedAssessment.timeLimitSeconds,
          }
        : null,
      recentProgress: progress.slice(0, 5),
      recentAssessments: assessmentAttempts.slice(0, 5),
    });
  });
}

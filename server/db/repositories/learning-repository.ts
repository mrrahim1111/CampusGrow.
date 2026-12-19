import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  courses,
  lessonProgress,
  lessons,
  lessonVersions,
  modules,
  quizAttempts,
  tracks,
} from "@/server/db/schema";

export async function listPublishedCurriculum() {
  const db = getDb();
  const trackRows = await db
    .select()
    .from(tracks)
    .where(eq(tracks.isPublished, true))
    .orderBy(asc(tracks.sortOrder));

  const courseRows = await db
    .select()
    .from(courses)
    .where(eq(courses.isPublished, true))
    .orderBy(asc(courses.sortOrder));

  const moduleRows = await db
    .select()
    .from(modules)
    .orderBy(asc(modules.sortOrder));

  const lessonRows = await db
    .select()
    .from(lessons)
    .orderBy(asc(lessons.sortOrder));

  return { trackRows, courseRows, moduleRows, lessonRows };
}

export async function findLessonWithPublishedVersion(lessonId: string) {
  const db = getDb();
  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId));

  if (!lesson || !lesson.currentVersionId) {
    return null;
  }

  const [version] = await db
    .select()
    .from(lessonVersions)
    .where(
      and(
        eq(lessonVersions.id, lesson.currentVersionId),
        eq(lessonVersions.isPublished, true),
      ),
    );

  if (!version) {
    return null;
  }

  return { lesson, version };
}

export async function listUserLessonProgress(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId))
    .orderBy(desc(lessonProgress.updatedAt));
}

export async function upsertUserLessonProgress(data: {
  userId: string;
  lessonId: string;
  lessonVersionId: string;
  status: "not_started" | "in_progress" | "completed";
  lastSectionIndex: number;
}) {
  const db = getDb();
  const now = new Date();
  const [saved] = await db
    .insert(lessonProgress)
    .values({
      userId: data.userId,
      lessonId: data.lessonId,
      lessonVersionId: data.lessonVersionId,
      status: data.status,
      lastSectionIndex: data.lastSectionIndex,
      completedAt: data.status === "completed" ? now : null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: {
        lessonVersionId: data.lessonVersionId,
        status: data.status,
        lastSectionIndex: data.lastSectionIndex,
        completedAt: data.status === "completed" ? now : null,
        updatedAt: now,
      },
    })
    .returning();

  return saved!;
}

export async function saveQuizAttempt(data: {
  userId: string;
  lessonId: string;
  lessonVersionId: string;
  answersJson: Record<string, string>;
  score: number;
  totalQuestions: number;
  passed: boolean;
}) {
  const db = getDb();
  const [attempt] = await db.insert(quizAttempts).values(data).returning();
  return attempt!;
}

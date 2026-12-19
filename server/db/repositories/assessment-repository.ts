import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  assessmentAnswers,
  assessmentAttempts,
  assessmentDefinitions,
  assessmentQuestions,
} from "@/server/db/schema";

export async function listPublishedAssessments() {
  const db = getDb();
  const defs = await db
    .select()
    .from(assessmentDefinitions)
    .where(eq(assessmentDefinitions.isPublished, true));

  const questions = await db
    .select()
    .from(assessmentQuestions)
    .orderBy(asc(assessmentQuestions.sortOrder));

  return defs.map((def) => ({
    ...def,
    questions: questions
      .filter((q) => q.assessmentId === def.id)
      .map((q) => ({
        id: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        options: q.optionsJson,
        relatedLessonId: q.relatedLessonId,
      })),
  }));
}

export async function findAssessmentWithKeyedQuestions(assessmentId: string) {
  const db = getDb();
  const [def] = await db
    .select()
    .from(assessmentDefinitions)
    .where(eq(assessmentDefinitions.id, assessmentId));

  if (!def || !def.isPublished) {
    return null;
  }

  const questions = await db
    .select()
    .from(assessmentQuestions)
    .where(eq(assessmentQuestions.assessmentId, assessmentId))
    .orderBy(asc(assessmentQuestions.sortOrder));

  return { def, questions };
}

export async function createScoredAssessmentAttempt(data: {
  userId: string;
  assessmentId: string;
  score: number;
  maxScore: number;
  answers: Array<{
    questionId: string;
    selectedOptionKey: string;
    isCorrect: boolean;
  }>;
}) {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .insert(assessmentAttempts)
      .values({
        userId: data.userId,
        assessmentId: data.assessmentId,
        status: "scored",
        score: data.score,
        maxScore: data.maxScore,
        startedAt: now,
        submittedAt: now,
        scoredAt: now,
      })
      .returning();

    if (attempt && data.answers.length > 0) {
      await tx.insert(assessmentAnswers).values(
        data.answers.map((a) => ({
          attemptId: attempt.id,
          questionId: a.questionId,
          selectedOptionKey: a.selectedOptionKey,
          isCorrect: a.isCorrect,
          answeredAt: now,
        })),
      );
    }

    return attempt!;
  });
}

export async function listUserAssessmentAttempts(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(assessmentAttempts)
    .where(eq(assessmentAttempts.userId, userId))
    .orderBy(desc(assessmentAttempts.startedAt));
}

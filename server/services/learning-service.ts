import { asc, eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import {
  lessonProgressSchema,
  lessonQuizSubmitSchema,
} from "@/lib/validation/schemas";
import { getDb } from "@/server/db";
import {
  learningActivity,
  lessonResources,
  lessons,
  modules,
  quizAttempts,
  subCourses,
  topics,
  type LessonQuizQuestion,
} from "@/server/db/schema";
import {
  findLessonWithPublishedVersion,
  listPublishedCurriculum,
  listUserLessonProgress,
  saveQuizAttempt,
  upsertUserLessonProgress,
} from "@/server/db/repositories/learning-repository";
import { getStudentRoadmap } from "./career-service";
import { createNotification } from "./notification-service";
import { recalculateStudentSkills } from "./skill-service";

export function scoreKnowledgeCheck(
  questions: LessonQuizQuestion[],
  submittedAnswers: Record<string, string>,
) {
  let correct = 0;
  const feedback = questions.map((q) => {
    const selected = submittedAnswers[q.id] ?? null;
    const isCorrect = selected === q.correctOptionKey;
    if (isCorrect) {
      correct += 1;
    }
    return {
      questionId: q.id,
      selectedOptionKey: selected,
      correctOptionKey: q.correctOptionKey,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = questions.length;
  const passed = total > 0 && correct >= Math.ceil(total * 0.6);

  return { score: correct, totalQuestions: total, passed, feedback };
}

export async function logLearningActivity(params: {
  userId: string;
  activityType: string;
  targetType: string;
  targetId: string;
  title: string;
  href: string;
  durationMinutes?: number;
}) {
  const db = getDb();
  const durationMinutes = Math.min(
    480,
    Math.max(0, Math.round(params.durationMinutes ?? 0)),
  );
  await db.insert(learningActivity).values({
    userId: params.userId,
    activityType: params.activityType,
    targetType: params.targetType,
    targetId: params.targetId,
    title: params.title,
    href: params.href,
    durationMinutes,
  });
}

export async function getCurriculumCatalog() {
  const { trackRows, courseRows, moduleRows, lessonRows } =
    await listPublishedCurriculum();

  const db = getDb();
  const [subCourseRows, topicRows] = await Promise.all([
    db.select().from(subCourses).orderBy(asc(subCourses.sortOrder)),
    db.select().from(topics).orderBy(asc(topics.sortOrder)),
  ]);

  return trackRows.map((track) => ({
    ...track,
    courses: courseRows
      .filter((c) => c.trackId === track.id)
      .map((course) => ({
        ...course,
        subCourses: subCourseRows.filter((sc) => sc.courseId === course.id),
        modules: moduleRows
          .filter((m) => m.courseId === course.id)
          .map((mod) => ({
            ...mod,
            topics: topicRows.filter((t) => t.moduleId === mod.id),
            lessons: lessonRows.filter((l) => l.moduleId === mod.id),
          })),
      })),
  }));
}

export async function getLessonForStudent(lessonId: string, userId?: string) {
  const found = await findLessonWithPublishedVersion(lessonId);
  if (!found) {
    throw new AppError("NOT_FOUND", "Lesson not found.", 404);
  }

  const { lesson, version } = found;
  const db = getDb();
  const [resources, modRow, siblingLessons, progressRows] = await Promise.all([
    db
      .select()
      .from(lessonResources)
      .where(eq(lessonResources.lessonId, lesson.id))
      .orderBy(asc(lessonResources.sortOrder)),
    db.select().from(modules).where(eq(modules.id, lesson.moduleId)),
    db
      .select({
        id: lessons.id,
        title: lessons.title,
        slug: lessons.slug,
        sortOrder: lessons.sortOrder,
      })
      .from(lessons)
      .where(eq(lessons.moduleId, lesson.moduleId))
      .orderBy(asc(lessons.sortOrder)),
    userId ? listUserLessonProgress(userId) : Promise.resolve([]),
  ]);

  const progressRow = progressRows.find((p) => p.lessonId === lesson.id);

  return {
    id: lesson.id,
    moduleId: lesson.moduleId,
    moduleTitle: modRow[0]?.title ?? "Module",
    slug: lesson.slug,
    title: lesson.title,
    versionId: version.id,
    versionNumber: version.versionNumber,
    completed: progressRow?.status === "completed",
    resources,
    siblingLessons,
    content: {
      whatItIs:
        version.contentJson.whatItIs ??
        version.contentJson.conceptExplanation ??
        "",
      whyItExists:
        version.contentJson.whyItExists ?? version.contentJson.analogy,
      howItIsUsed:
        version.contentJson.howItIsUsed ??
        version.contentJson.internalMechanics ??
        "",
      conceptExplanation:
        version.contentJson.conceptExplanation ??
        version.contentJson.whatItIs ??
        "",
      analogy: version.contentJson.analogy,
      internalMechanics:
        version.contentJson.internalMechanics ??
        version.contentJson.howItIsUsed ??
        "",
      productionContext: version.contentJson.productionContext,
      learningObjectives: version.contentJson.learningObjectives ?? [],
      commonMistakes: version.contentJson.commonMistakes ?? [],
      bestPractices: version.contentJson.bestPractices ?? [],
      keyTakeaways: version.contentJson.keyTakeaways ?? [],
      practiceExercises: version.contentJson.practiceExercises ?? [],
      relatedTopics: version.contentJson.relatedTopics ?? [],
      estimatedMinutes: version.contentJson.estimatedMinutes ?? 20,
      codeExamples: version.contentJson.codeExamples,
      knowledgeCheck: version.contentJson.knowledgeCheck.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
      })),
    },
  };
}

export async function getStudentProgress(userId: string) {
  return listUserLessonProgress(userId);
}

export async function saveStudentProgress(userId: string, input: unknown) {
  const parsed = lessonProgressSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid progress payload.",
      400,
    );
  }

  const found = await findLessonWithPublishedVersion(parsed.data.lessonId);
  if (!found) {
    throw new AppError("NOT_FOUND", "Lesson not found.", 404);
  }

  const saved = await upsertUserLessonProgress({
    userId,
    lessonId: parsed.data.lessonId,
    lessonVersionId: found.version.id,
    status: parsed.data.status,
    lastSectionIndex: parsed.data.lastSectionIndex,
  });

  const studyMinutes =
    parsed.data.durationMinutes > 0
      ? parsed.data.durationMinutes
      : parsed.data.status === "completed"
        ? found.version.contentJson.estimatedMinutes ?? 15
        : 5;

  await logLearningActivity({
    userId,
    activityType:
      parsed.data.status === "completed" ? "lesson_completed" : "lesson_studied",
    targetType: "lesson",
    targetId: found.lesson.id,
    title: found.lesson.title,
    href: `/lessons/${found.lesson.id}`,
    durationMinutes: studyMinutes,
  });

  if (parsed.data.status === "completed") {
    await createNotification({
      userId,
      kind: "milestone",
      title: `Lesson completed: ${found.lesson.title}`,
      body: "+20 CG Points earned toward your learning roadmap.",
      href: `/lessons/${found.lesson.id}`,
    });
    await recalculateStudentSkills(userId);
  }

  return saved;
}

export async function submitLessonQuiz(
  userId: string,
  lessonIdFromPath: string,
  input: unknown,
) {
  const parsed = lessonQuizSubmitSchema.safeParse({
    ...(typeof input === "object" && input !== null ? input : {}),
    lessonId: lessonIdFromPath,
  });
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid quiz submission.",
      400,
    );
  }

  const found = await findLessonWithPublishedVersion(parsed.data.lessonId);
  if (!found) {
    throw new AppError("NOT_FOUND", "Lesson not found.", 404);
  }

  const result = scoreKnowledgeCheck(
    found.version.contentJson.knowledgeCheck,
    parsed.data.answers,
  );

  const attempt = await saveQuizAttempt({
    userId,
    lessonId: parsed.data.lessonId,
    lessonVersionId: found.version.id,
    answersJson: parsed.data.answers,
    score: result.score,
    totalQuestions: result.totalQuestions,
    passed: result.passed,
  });

  await logLearningActivity({
    userId,
    activityType: result.passed ? "quiz_passed" : "quiz_attempted",
    targetType: "lesson",
    targetId: found.lesson.id,
    title: `${found.lesson.title} Knowledge Check`,
    href: `/lessons/${found.lesson.id}`,
    durationMinutes: 10,
  });

  if (result.passed) {
    await createNotification({
      userId,
      kind: "milestone",
      title: `Quiz passed (${result.score}/${result.totalQuestions})`,
      body: `${found.lesson.title} verified (+10 CG Points).`,
      href: `/lessons/${found.lesson.id}`,
    });
    await recalculateStudentSkills(userId);
  }

  return {
    attemptId: attempt.id,
    ...result,
  };
}

export async function getProgressSummary(userId: string) {
  const db = getDb();
  const [progress, quizzes, activityRows, allLessons, roadmap] =
    await Promise.all([
      listUserLessonProgress(userId),
      db.select().from(quizAttempts).where(eq(quizAttempts.userId, userId)),
      db
        .select()
        .from(learningActivity)
        .where(eq(learningActivity.userId, userId)),
      db.select({ id: lessons.id }).from(lessons),
      getStudentRoadmap(userId),
    ]);

  // Last 7 UTC days Mon..Sun or trailing 7 days for weekly study chart
  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];
  const now = new Date();
  const dailyMap = new Map<string, number>();

  for (const row of activityRows) {
    const dayKey = row.createdAt.toISOString().slice(0, 10);
    dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + row.durationMinutes);
  }

  const weeklySeries: Array<{ date: string; label: string; minutes: number }> = [];
  let totalMinutesLast7Days = 0;

  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(now.getTime() - offset * 86_400_000);
    const key = dt.toISOString().slice(0, 10);
    const minutes = dailyMap.get(key) ?? 0;
    totalMinutesLast7Days += minutes;
    weeklySeries.push({
      date: key,
      label: dayNames[dt.getUTCDay()] ?? "D",
      minutes,
    });
  }

  const completedLessons = progress.filter(
    (p) => p.status === "completed",
  ).length;
  const totalLessonsCount = Math.max(allLessons.length, 1);

  return {
    completedLessons,
    totalLessons: allLessons.length,
    overallProgressPercent:
      completedLessons === 0
        ? 0
        : Math.min(100, Math.round((completedLessons / totalLessonsCount) * 100)),
    passedQuizzes: quizzes.filter((q) => q.passed).length,
    totalQuizAttempts: quizzes.length,
    totalMinutesLast7Days,
    weeklySeries,
    roadmap,
    recentActivity: activityRows.slice(-10).reverse(),
  };
}

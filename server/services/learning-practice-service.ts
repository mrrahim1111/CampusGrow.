import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { DSA_TOPICS_CATALOG } from "@/content/learning/dsa-challenges-catalog";
import { AppError } from "@/lib/errors";
import { routeAiRequest } from "@/server/ai/router";
import { getDb } from "@/server/db";
import {
  challengeSubmissions,
  challengeTestCases,
  codingChallenges,
  courses,
  exerciseSubmissions,
  interactiveExercises,
  interviewQuestions,
  learningActivity,
  lessons,
  modules,
  programmingReferences,
  tutorialTracks,
} from "@/server/db/schema";
import { findLessonWithPublishedVersion } from "@/server/db/repositories/learning-repository";
import { runInIsolatedSandbox } from "@/server/execution/adapter";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";
import { getStudentRoadmap } from "./career-service";
import { ensureLearningPlatformSeeded } from "./learning-platform-seed";

export const playgroundRunSchema = z.object({
  runtime: z.enum(["node22", "python312"]),
  code: z.string().trim().min(1).max(20_000),
});

export const challengeSubmitSchema = z.object({
  challengeId: z.string().uuid(),
  runtime: z.enum(["node22", "python312"]),
  code: z.string().trim().min(1).max(20_000),
});

export const exerciseSubmitSchema = z.object({
  exerciseId: z.string().uuid(),
  answer: z.string().trim().min(1).max(1000),
});

export const lessonAssistantSchema = z.object({
  lessonId: z.string().uuid(),
  question: z.string().trim().min(2).max(2000),
});

export async function getLearningPlatformHub(params: {
  userId?: string;
  q?: string;
  technology?: string;
  difficulty?: string;
  category?: string;
}) {
  await ensureLearningPlatformSeeded();
  const db = getDb();

  const [
    tutRows,
    refRows,
    chalRows,
    exRows,
    intRows,
    passedSubs,
    solvedExercises,
    courseRows,
    lessonRows,
  ] = await Promise.all([
    db
      .select()
      .from(tutorialTracks)
      .where(eq(tutorialTracks.isPublished, true))
      .orderBy(asc(tutorialTracks.sortOrder)),
    db
      .select()
      .from(programmingReferences)
      .where(eq(programmingReferences.isPublished, true))
      .orderBy(asc(programmingReferences.sortOrder)),
    db
      .select()
      .from(codingChallenges)
      .where(eq(codingChallenges.isPublished, true))
      .orderBy(asc(codingChallenges.sortOrder)),
    db
      .select()
      .from(interactiveExercises)
      .where(eq(interactiveExercises.isPublished, true))
      .orderBy(asc(interactiveExercises.sortOrder)),
    db
      .select()
      .from(interviewQuestions)
      .where(eq(interviewQuestions.isPublished, true))
      .orderBy(asc(interviewQuestions.sortOrder)),
    params.userId
      ? db
          .select({
            challengeId: challengeSubmissions.challengeId,
            status: challengeSubmissions.status,
          })
          .from(challengeSubmissions)
          .where(eq(challengeSubmissions.userId, params.userId))
      : Promise.resolve([]),
    params.userId
      ? db
          .select({
            exerciseId: exerciseSubmissions.exerciseId,
            isCorrect: exerciseSubmissions.isCorrect,
          })
          .from(exerciseSubmissions)
          .where(eq(exerciseSubmissions.userId, params.userId))
      : Promise.resolve([]),
    db
      .select({
        id: courses.id,
        slug: courses.slug,
        title: courses.title,
        difficulty: courses.difficulty,
      })
      .from(courses)
      .where(eq(courses.isPublished, true))
      .limit(100),
    db
      .select({
        id: lessons.id,
        slug: lessons.slug,
        title: lessons.title,
      })
      .from(lessons)
      .limit(200),
  ]);

  const solvedChallengeIds = new Set(
    passedSubs.filter((s) => s.status === "passed").map((s) => s.challengeId),
  );
  const solvedExerciseIds = new Set(
    solvedExercises.filter((s) => s.isCorrect).map((s) => s.exerciseId),
  );

  const q = params.q?.trim().toLowerCase() ?? "";
  const tech = params.technology?.trim().toLowerCase() ?? "";
  const diff = params.difficulty?.trim().toLowerCase() ?? "";
  const cat = params.category?.trim().toLowerCase() ?? "";

  const tutorials = tutRows.filter((t) => {
    if (tech && t.slug !== tech && !t.title.toLowerCase().includes(tech)) return false;
    if (cat && t.category !== cat) return false;
    if (q && !`${t.title} ${t.summary} ${t.slug}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const references = refRows.filter((r) => {
    if (tech && r.technologySlug !== tech) return false;
    if (q && !`${r.title} ${r.technologyName} ${r.category} ${r.syntaxSignature} ${r.description}`.toLowerCase().includes(q))
      return false;
    return true;
  });

  const challenges = chalRows
    .filter((c) => {
      if (diff && c.difficulty !== diff) return false;
      if (cat && c.category !== cat && c.dsaTopicSlug !== cat) return false;
      if (q && !`${c.title} ${c.dsaTopicSlug} ${c.problemStatement}`.toLowerCase().includes(q))
        return false;
      return true;
    })
    .map((c) => ({
      ...c,
      solved: solvedChallengeIds.has(c.id),
    }));

  const exercises = exRows
    .filter((ex) => {
      if (tech && ex.tutorialSlug !== tech) return false;
      if (diff && ex.difficulty !== diff) return false;
      if (q && !`${ex.prompt} ${ex.tutorialSlug}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .map((ex) => ({
      ...ex,
      solved: solvedExerciseIds.has(ex.id),
    }));

  const interviews = intRows.filter((iq) => {
    if (diff && iq.difficulty !== diff) return false;
    if (cat && iq.domainSlug !== cat) return false;
    if (q && !`${iq.question} ${iq.domainName} ${iq.answerSummary}`.toLowerCase().includes(q))
      return false;
    return true;
  });

  const matchingCourses = q
    ? courseRows.filter((c) => `${c.title} ${c.slug}`.toLowerCase().includes(q)).slice(0, 12)
    : [];
  const matchingLessons = q
    ? lessonRows.filter((l) => l.title.toLowerCase().includes(q)).slice(0, 12)
    : [];

  return {
    tutorials,
    references,
    dsaTopics: DSA_TOPICS_CATALOG.filter(
      (t) => !q || `${t.title} ${t.summary} ${t.slug}`.toLowerCase().includes(q),
    ),
    challenges,
    exercises,
    interviews,
    matchingCourses,
    matchingLessons,
    stats: {
      tutorialsCount: tutRows.length,
      referencesCount: refRows.length,
      dsaTopicsCount: DSA_TOPICS_CATALOG.length,
      challengesCount: chalRows.length,
      solvedChallengesCount: solvedChallengeIds.size,
      solvedExercisesCount: solvedExerciseIds.size,
      interviewsCount: intRows.length,
    },
  };
}

export async function runPlaygroundCode(params: {
  userId: string;
  input: unknown;
}) {
  await enforceDistributedRateLimit(`playground:${params.userId}`, 20, 60_000);
  const parsed = playgroundRunSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid playground payload.",
      400,
    );
  }

  const result = await runInIsolatedSandbox({
    runtime: parsed.data.runtime,
    code: parsed.data.code,
    timeoutMs: 10_000,
  });

  return result;
}

function wrapChallengeHarness(params: {
  runtime: "node22" | "python312";
  code: string;
  inputPayload: string;
}): string {
  const serializedInput = JSON.stringify(params.inputPayload);
  if (params.runtime === "python312") {
    return `import io as __cg_io, sys as __cg_sys\n__cg_sys.stdin = __cg_io.StringIO(${serializedInput})\n${params.code}`;
  }
  return `const __CG_STDIN = ${serializedInput};\nfunction readInput() { return __CG_STDIN; }\n${params.code}`;
}

export async function evaluateCodingChallengeSubmission(params: {
  userId: string;
  input: unknown;
}) {
  await enforceDistributedRateLimit(`challenge-sub:${params.userId}`, 10, 60_000);
  const parsed = challengeSubmitSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid coding submission.",
      400,
    );
  }

  const db = getDb();
  const [challenge] = await db
    .select()
    .from(codingChallenges)
    .where(
      and(
        eq(codingChallenges.id, parsed.data.challengeId),
        eq(codingChallenges.isPublished, true),
      ),
    );
  if (!challenge) {
    throw new AppError("NOT_FOUND", "Coding challenge not found.", 404);
  }

  const cases = await db
    .select()
    .from(challengeTestCases)
    .where(eq(challengeTestCases.challengeId, challenge.id))
    .orderBy(asc(challengeTestCases.sortOrder));

  if (cases.length === 0) {
    throw new AppError("CONFLICT", "Challenge has no configured test cases.", 409);
  }

  const results: Array<{
    caseId: string;
    description: string;
    isHidden: boolean;
    passed: boolean;
    actualStdout?: string;
    expectedStdout?: string;
    stderr?: string;
  }> = [];

  let passedCount = 0;
  let totalDuration = 0;
  let overallStatus: "passed" | "failed" | "error" | "timed_out" = "passed";

  for (const tc of cases) {
    const wrappedCode = wrapChallengeHarness({
      runtime: parsed.data.runtime,
      code: parsed.data.code,
      inputPayload: tc.inputPayload,
    });

    const execOut = await runInIsolatedSandbox({
      runtime: parsed.data.runtime,
      code: wrappedCode,
      timeoutMs: 8_000,
    });

    totalDuration += execOut.durationMs;
    const actualNorm = execOut.stdout.replace(/\r\n/g, "\n").trim();
    const expectedNorm = tc.expectedStdout.replace(/\r\n/g, "\n").trim();
    const passed = execOut.exitCode === 0 && actualNorm === expectedNorm;

    if (passed) {
      passedCount += 1;
    } else if (execOut.status === "timed_out") {
      overallStatus = "timed_out";
    } else if (execOut.exitCode !== 0 && overallStatus === "passed") {
      overallStatus = "error";
    } else if (overallStatus === "passed") {
      overallStatus = "failed";
    }

    results.push({
      caseId: tc.id,
      description: tc.isHidden ? "Hidden verification case" : tc.description,
      isHidden: tc.isHidden,
      passed,
      ...(tc.isHidden
        ? {}
        : {
            actualStdout: actualNorm,
            expectedStdout: expectedNorm,
          }),
      ...(execOut.stderr ? { stderr: execOut.stderr.slice(0, 400) } : {}),
    });
  }

  const finalStatus = passedCount === cases.length ? "passed" : overallStatus;

  const [saved] = await db
    .insert(challengeSubmissions)
    .values({
      userId: params.userId,
      challengeId: challenge.id,
      runtime: parsed.data.runtime,
      code: parsed.data.code,
      status: finalStatus,
      passedCases: passedCount,
      totalCases: cases.length,
      resultsJson: results,
      durationMs: totalDuration,
    })
    .returning();

  await db.insert(learningActivity).values({
    userId: params.userId,
    activityType: finalStatus === "passed" ? "challenge_passed" : "challenge_attempted",
    targetType: "challenge",
    targetId: challenge.id,
    title: `${finalStatus === "passed" ? "Solved" : "Attempted"} ${challenge.title}`,
    href: "/curriculum?tab=dsa",
    durationMinutes: 5,
  });

  return {
    submission: saved!,
    status: finalStatus,
    passedCases: passedCount,
    totalCases: cases.length,
    results,
  };
}

export async function submitInteractiveExercise(params: {
  userId: string;
  input: unknown;
}) {
  await enforceDistributedRateLimit(`exercise-sub:${params.userId}`, 30, 60_000);
  const parsed = exerciseSubmitSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid exercise submission.",
      400,
    );
  }

  const db = getDb();
  const [ex] = await db
    .select()
    .from(interactiveExercises)
    .where(eq(interactiveExercises.id, parsed.data.exerciseId));
  if (!ex) {
    throw new AppError("NOT_FOUND", "Exercise not found.", 404);
  }

  const isCorrect =
    parsed.data.answer.trim().toLowerCase() ===
    ex.correctAnswer.trim().toLowerCase();

  await db.insert(exerciseSubmissions).values({
    userId: params.userId,
    exerciseId: ex.id,
    submittedAnswer: parsed.data.answer.trim(),
    isCorrect,
  });

  return {
    isCorrect,
    hint: isCorrect ? null : ex.hint,
    explanation: isCorrect ? ex.explanation : null,
    correctAnswer: isCorrect ? ex.correctAnswer : null,
  };
}

export async function askLessonLearningAssistant(params: {
  userId: string;
  input: unknown;
}) {
  await enforceDistributedRateLimit(`lesson-ai:${params.userId}`, 15, 60_000);
  const parsed = lessonAssistantSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid question.",
      400,
    );
  }

  const found = await findLessonWithPublishedVersion(parsed.data.lessonId);
  if (!found) {
    throw new AppError("NOT_FOUND", "Lesson not found.", 404);
  }

  const db = getDb();
  const [roadmap, [modRow]] = await Promise.all([
    getStudentRoadmap(params.userId).catch(() => null),
    db.select().from(modules).where(eq(modules.id, found.lesson.moduleId)),
  ]);

  let courseTitle = "CampusGrow Core Course";
  if (modRow?.courseId) {
    const [courseRow] = await db
      .select({ title: courses.title })
      .from(courses)
      .where(eq(courses.id, modRow.courseId));
    if (courseRow?.title) courseTitle = courseRow.title;
  }

  const c = found.version.contentJson;
  const lessonContextBlock = [
    `Student Career Role: ${roadmap?.roleTitle ?? "Exploring Computer Science"}`,
    `Course: ${courseTitle}`,
    `Module: ${modRow?.title ?? "Module"}`,
    `Current Lesson: ${found.lesson.title}`,
    `Objectives: ${(c.learningObjectives ?? []).join("; ")}`,
    `Concept Summary: ${(c.whatItIs ?? c.conceptExplanation ?? "").slice(0, 600)}`,
    `Code Examples Titles: ${c.codeExamples.map((e) => `${e.language}:${e.title}`).join(", ")}`,
  ].join("\n");

  const reply = await routeAiRequest(
    {
      systemInstruction: `You are CampusGrow's Lesson Learning Assistant.
Use the student's active career path, course, module, and lesson context below to teach clearly with simple English, concrete examples, and hints.
IMPORTANT: Guide students and help them debug or understand concepts, WITHOUT revealing raw answer keys to any lesson quiz or graded exercise directly.

${lessonContextBlock}`,
      messages: [{ role: "user", content: parsed.data.question }],
      temperature: 0.35,
      maxTokens: 900,
    },
    {
      taskType: "chat",
      preferredProvider: "gemini",
      userId: params.userId,
      freeFirst: true,
    },
  );

  return {
    reply: reply.text,
    providerSlug: reply.providerSlug,
    modelId: reply.modelId,
    lessonTitle: found.lesson.title,
    courseTitle,
  };
}

export async function getUserChallengeHistory(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(challengeSubmissions)
    .where(eq(challengeSubmissions.userId, userId))
    .orderBy(desc(challengeSubmissions.createdAt))
    .limit(20);
}

import { AppError } from "@/lib/errors";
import { assessmentSubmitSchema } from "@/lib/validation/schemas";
import {
  createScoredAssessmentAttempt,
  findAssessmentWithKeyedQuestions,
  listPublishedAssessments,
  listUserAssessmentAttempts,
} from "@/server/db/repositories/assessment-repository";
import { logLearningActivity } from "./learning-service";
import { createNotification } from "./notification-service";
import { recalculateStudentSkills } from "./skill-service";

export function gradeAssessmentQuestion(
  question: {
    questionType: string;
    correctOptionKey: string;
    acceptedAnswersJson: string[] | null;
  },
  submittedRaw: string,
): boolean {
  const submitted = submittedRaw.trim();
  if (!submitted) return false;

  if (question.questionType === "short_answer" || question.questionType === "coding") {
    const normalized = submitted.toLowerCase();
    const accepted = [
      question.correctOptionKey.toLowerCase(),
      ...(question.acceptedAnswersJson ?? []).map((a) => a.toLowerCase()),
    ];
    return accepted.some((ans) => ans && normalized.includes(ans));
  }

  if (question.questionType === "multi_select") {
    const expected = question.correctOptionKey
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .sort();
    const given = submitted
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .sort();
    return (
      expected.length === given.length &&
      expected.every((val, i) => val === given[i])
    );
  }

  return submitted.toLowerCase() === question.correctOptionKey.toLowerCase();
}

export async function getAssessmentsForStudent(userId: string) {
  const [assessments, attempts] = await Promise.all([
    listPublishedAssessments(),
    listUserAssessmentAttempts(userId),
  ]);

  return { assessments, attempts };
}

export async function submitAssessmentAttempt(userId: string, input: unknown) {
  const parsed = assessmentSubmitSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid assessment submission.",
      400,
    );
  }

  const found = await findAssessmentWithKeyedQuestions(
    parsed.data.assessmentId,
  );
  if (!found) {
    throw new AppError("NOT_FOUND", "Assessment not found.", 404);
  }

  let correctCount = 0;
  const graded = found.questions.map((q) => {
    const selected = parsed.data.answers[q.id] ?? "";
    const isCorrect = gradeAssessmentQuestion(q, selected);
    if (isCorrect) {
      correctCount += 1;
    }
    return {
      questionId: q.id,
      selectedOptionKey: selected,
      correctOptionKey: q.correctOptionKey,
      isCorrect,
      explanation: q.explanation,
      relatedLessonId: q.relatedLessonId,
    };
  });

  const maxScore = 100;
  const percentageScore =
    found.questions.length > 0
      ? Math.round((correctCount / found.questions.length) * 100)
      : 0;

  const attempt = await createScoredAssessmentAttempt({
    userId,
    assessmentId: found.def.id,
    score: percentageScore,
    maxScore,
    answers: graded.map((g) => ({
      questionId: g.questionId,
      selectedOptionKey: g.selectedOptionKey,
      isCorrect: g.isCorrect,
    })),
  });

  const passed = percentageScore >= found.def.passingScore;

  await logLearningActivity({
    userId,
    activityType: passed ? "assessment_passed" : "assessment_attempted",
    targetType: "assessment",
    targetId: found.def.id,
    title: found.def.title,
    href: "/studio?tab=assessments",
    durationMinutes: 15,
  });

  await createNotification({
    userId,
    kind: "assessment",
    title: `${found.def.title}: ${percentageScore}%`,
    body: passed
      ? "Passed assessment! (+25 CG Points)."
      : "Review missed questions and suggested lessons in Studio.",
    href: "/studio?tab=assessments",
  });

  await recalculateStudentSkills(userId);

  const recommendedLessonIds = Array.from(
    new Set(
      graded
        .filter((g) => !g.isCorrect && g.relatedLessonId)
        .map((g) => g.relatedLessonId!),
    ),
  );

  return {
    attempt,
    passed,
    correctCount,
    totalQuestions: found.questions.length,
    feedback: graded,
    recommendedLessonIds,
  };
}

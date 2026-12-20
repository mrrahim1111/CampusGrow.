import { count } from "drizzle-orm";
import {
  CODING_CHALLENGES_SEED,
} from "@/content/learning/dsa-challenges-catalog";
import {
  INTERACTIVE_EXERCISES_SEED,
  INTERVIEW_QUESTIONS_SEED,
} from "@/content/learning/exercises-interview-catalog";
import { PROGRAMMING_REFERENCES_SEED } from "@/content/learning/references-catalog";
import { TUTORIAL_TRACKS_SEED } from "@/content/learning/tutorials-catalog";
import { getDb } from "@/server/db";
import {
  challengeTestCases,
  codingChallenges,
  interactiveExercises,
  interviewQuestions,
  programmingReferences,
  tutorialTracks,
} from "@/server/db/schema";

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  const db = getDb();

  const [tutCount, refCount, chalCount, exCount, intCount] = await Promise.all([
    db.select({ c: count() }).from(tutorialTracks),
    db.select({ c: count() }).from(programmingReferences),
    db.select({ c: count() }).from(codingChallenges),
    db.select({ c: count() }).from(interactiveExercises),
    db.select({ c: count() }).from(interviewQuestions),
  ]);

  if ((tutCount[0]?.c ?? 0) === 0) {
    for (const item of TUTORIAL_TRACKS_SEED) {
      await db
        .insert(tutorialTracks)
        .values({
          slug: item.slug,
          title: item.title,
          category: item.category,
          summary: item.summary,
          prerequisitesJson: item.prerequisites,
          tocJson: item.toc,
          runnableRuntime: item.runnableRuntime,
          sortOrder: item.sortOrder,
          isPublished: true,
        })
        .onConflictDoNothing();
    }
  }

  if ((refCount[0]?.c ?? 0) === 0) {
    for (const ref of PROGRAMMING_REFERENCES_SEED) {
      await db
        .insert(programmingReferences)
        .values({
          technologySlug: ref.technologySlug,
          technologyName: ref.technologyName,
          category: ref.category,
          slug: ref.slug,
          title: ref.title,
          syntaxSignature: ref.syntaxSignature,
          description: ref.description,
          exampleCode: ref.exampleCode,
          runnableRuntime: ref.runnableRuntime,
          notes: ref.notes,
          sortOrder: ref.sortOrder,
          isPublished: true,
        })
        .onConflictDoNothing();
    }
  }

  if ((chalCount[0]?.c ?? 0) === 0) {
    for (const ch of CODING_CHALLENGES_SEED) {
      const [inserted] = await db
        .insert(codingChallenges)
        .values({
          slug: ch.slug,
          title: ch.title,
          category: ch.category,
          dsaTopicSlug: ch.dsaTopicSlug,
          difficulty: ch.difficulty,
          problemStatement: ch.problemStatement,
          inputFormat: ch.inputFormat,
          outputFormat: ch.outputFormat,
          constraintsText: ch.constraintsText,
          examplesJson: ch.examples,
          starterCodeJson: ch.starterCode,
          solutionCodeJson: ch.solutionCode,
          complexityAnalysis: ch.complexityAnalysis,
          hintsJson: ch.hints,
          tagsJson: ch.tags,
          sortOrder: ch.sortOrder,
          isPublished: true,
        })
        .onConflictDoNothing()
        .returning({ id: codingChallenges.id });

      if (inserted && ch.testCases.length > 0) {
        await db.insert(challengeTestCases).values(
          ch.testCases.map((tc, idx) => ({
            challengeId: inserted.id,
            inputPayload: tc.inputPayload,
            expectedStdout: tc.expectedStdout,
            description: tc.description,
            isHidden: tc.isHidden,
            sortOrder: idx + 1,
          })),
        );
      }
    }
  }

  if ((exCount[0]?.c ?? 0) === 0) {
    await db.insert(interactiveExercises).values(
      INTERACTIVE_EXERCISES_SEED.map((ex) => ({
        tutorialSlug: ex.tutorialSlug,
        exerciseType: ex.exerciseType,
        difficulty: ex.difficulty,
        prompt: ex.prompt,
        codeSnippet: ex.codeSnippet,
        optionsJson: ex.options,
        correctAnswer: ex.correctAnswer,
        hint: ex.hint,
        explanation: ex.explanation,
        sortOrder: ex.sortOrder,
        isPublished: true,
      })),
    );
  }

  if ((intCount[0]?.c ?? 0) === 0) {
    await db.insert(interviewQuestions).values(
      INTERVIEW_QUESTIONS_SEED.map((iq) => ({
        domainSlug: iq.domainSlug,
        domainName: iq.domainName,
        difficulty: iq.difficulty,
        question: iq.question,
        answerSummary: iq.answerSummary,
        keyPointsJson: iq.keyPoints,
        codeExample: iq.codeExample ?? null,
        followUpsJson: iq.followUps,
        tagsJson: iq.tags,
        sortOrder: iq.sortOrder,
        isPublished: true,
      })),
    );
  }
}

export async function ensureLearningPlatformSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

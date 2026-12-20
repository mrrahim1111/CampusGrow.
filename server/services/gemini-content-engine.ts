import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { callGeminiProvider } from "@/server/ai/providers";
import { getDb } from "@/server/db";
import {
  auditEvents,
  challengeTestCases,
  codingChallenges,
  contentDrafts,
  courses,
  interviewQuestions,
  lessonVersions,
  lessons,
  modules,
  programmingReferences,
  subCourses,
  topics,
  tracks,
  tutorialTracks,
} from "@/server/db/schema";

export type GenerationStage =
  | "curriculum_plan"
  | "course"
  | "module"
  | "lesson"
  | "tutorial"
  | "reference"
  | "challenge"
  | "interview";

export interface DraftValidationReport {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

const generatedLessonSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(3),
  estimatedMinutes: z.number().int().min(5).max(120).default(20),
  learningObjectives: z.array(z.string().min(4)).min(2).max(6),
  whatItIs: z.string().min(30),
  whyItExists: z.string().min(25),
  howItIsUsed: z.string().min(25),
  conceptExplanation: z.string().min(30),
  analogy: z.string().min(15),
  internalMechanics: z.string().min(20),
  productionContext: z.string().min(20),
  commonMistakes: z.array(z.string().min(5)).min(2),
  bestPractices: z.array(z.string().min(5)).min(2),
  keyTakeaways: z.array(z.string().min(5)).min(2),
  practiceExercises: z.array(z.string().min(8)).min(1),
  codeExamples: z
    .array(
      z.object({
        language: z.string().min(1),
        title: z.string().min(2),
        code: z.string().min(10),
      }),
    )
    .min(1),
  knowledgeCheck: z
    .array(
      z.object({
        id: z.string().min(1),
        prompt: z.string().min(8),
        options: z
          .array(z.object({ key: z.string().min(1), label: z.string().min(1) }))
          .length(4),
        correctOptionKey: z.string().min(1),
        explanation: z.string().min(8),
      }),
    )
    .length(5),
});

const generatedCourseSchema = z.object({
  trackSlug: z.string().min(2).default("core-cs-engineering"),
  slug: z.string().min(2),
  title: z.string().min(3),
  description: z.string().min(20),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  estimatedMinutes: z.number().int().min(30).max(1200).default(120),
  objectives: z.array(z.string().min(4)).min(2),
  skillsCovered: z.array(z.string().min(2)).min(2),
  technologies: z.array(z.string().min(1)).min(1),
  subCourseTitle: z.string().min(3),
  moduleTitle: z.string().min(3),
  topicTitle: z.string().min(3),
});

const generatedReferenceSchema = z.object({
  technologySlug: z.string().min(1),
  technologyName: z.string().min(1),
  category: z.string().min(2),
  slug: z.string().min(2),
  title: z.string().min(2),
  syntaxSignature: z.string().min(3),
  description: z.string().min(15),
  exampleCode: z.string().min(8),
  runnableRuntime: z.enum(["node22", "python312", "html_preview", "none"]).default("none"),
  notes: z.string().default(""),
});

const generatedChallengeSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(3),
  category: z.enum(["dsa", "language", "interview", "debugging"]).default("dsa"),
  dsaTopicSlug: z.string().min(2),
  difficulty: z.enum(["easy", "medium", "hard"]).default("easy"),
  problemStatement: z.string().min(25),
  inputFormat: z.string().min(5),
  outputFormat: z.string().min(5),
  constraintsText: z.string().min(3),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional(),
      }),
    )
    .min(1),
  starterCodePython: z.string().min(10),
  starterCodeJs: z.string().min(10),
  solutionCodePython: z.string().min(15),
  solutionCodeJs: z.string().min(15),
  complexityAnalysis: z.string().min(10),
  hints: z.array(z.string().min(5)).min(1),
  tags: z.array(z.string().min(2)).min(1),
  testCases: z
    .array(
      z.object({
        inputPayload: z.string(),
        expectedStdout: z.string().min(1),
        description: z.string().min(2),
        isHidden: z.boolean().default(false),
      }),
    )
    .min(2),
});

const generatedInterviewSchema = z.object({
  domainSlug: z.string().min(2),
  domainName: z.string().min(2),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  question: z.string().min(10),
  answerSummary: z.string().min(25),
  keyPoints: z.array(z.string().min(5)).min(2),
  codeExample: z.string().nullable().optional(),
  followUps: z.array(z.string().min(5)).min(1),
  tags: z.array(z.string().min(2)).min(1),
});

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

function checkJsSyntaxSafe(code: string): string | null {
  try {
    // Parse syntax without executing
    new Function(code);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : "Invalid JavaScript syntax";
  }
}

export function validateGeneratedDraft(
  stage: GenerationStage,
  payload: Record<string, unknown>,
): DraftValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (stage === "lesson") {
    const parsed = generatedLessonSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push(
        ...parsed.error.issues.map(
          (i) => `${i.path.join(".") || "lesson"}: ${i.message}`,
        ),
      );
      return { valid: false, warnings, errors };
    }
    for (const ex of parsed.data.codeExamples) {
      if (
        (ex.language === "javascript" || ex.language === "js") &&
        !ex.code.includes("import ") &&
        !ex.code.includes("export ")
      ) {
        const syntaxErr = checkJsSyntaxSafe(ex.code);
        if (syntaxErr) {
          warnings.push(`JS snippet "${ex.title}" parser warning: ${syntaxErr}`);
        }
      }
    }
    for (const q of parsed.data.knowledgeCheck) {
      const keys = new Set(q.options.map((o) => o.key));
      if (!keys.has(q.correctOptionKey)) {
        errors.push(`Question "${q.id}" correctOptionKey is not in options.`);
      }
    }
  } else if (stage === "course") {
    const parsed = generatedCourseSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push(
        ...parsed.error.issues.map(
          (i) => `${i.path.join(".") || "course"}: ${i.message}`,
        ),
      );
    }
  } else if (stage === "reference") {
    const parsed = generatedReferenceSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push(
        ...parsed.error.issues.map(
          (i) => `${i.path.join(".") || "reference"}: ${i.message}`,
        ),
      );
    }
  } else if (stage === "challenge") {
    const parsed = generatedChallengeSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push(
        ...parsed.error.issues.map(
          (i) => `${i.path.join(".") || "challenge"}: ${i.message}`,
        ),
      );
    } else if (!parsed.data.testCases.some((tc) => tc.isHidden)) {
      warnings.push("Challenge has no hidden test case yet.");
    }
  } else if (stage === "interview") {
    const parsed = generatedInterviewSchema.safeParse(payload);
    if (!parsed.success) {
      errors.push(
        ...parsed.error.issues.map(
          (i) => `${i.path.join(".") || "interview"}: ${i.message}`,
        ),
      );
    }
  } else if (Object.keys(payload).length === 0) {
    errors.push("Generated payload cannot be empty.");
  }

  return { valid: errors.length === 0, warnings, errors };
}

function buildStagePrompt(params: {
  stage: GenerationStage;
  topic: string;
  targetSlug: string;
  technology?: string;
  difficulty?: string;
  contextHint?: string;
}) {
  const sharedRules =
    "Return ONLY valid raw JSON (no markdown fences). Use beginner-friendly, accurate technical English, verified syntax, zero placeholders or TODOs.";

  switch (params.stage) {
    case "lesson":
      return {
        system: `You are CampusGrow's principal CS curriculum author. ${sharedRules}`,
        user: `Generate a comprehensive original lesson on "${params.topic}" (slug: "${params.targetSlug}", technology: "${params.technology ?? "General CS"}", difficulty: "${params.difficulty ?? "beginner"}", extra context: "${params.contextHint ?? "CampusGrow standard"}").
JSON schema:
{
  "slug": "${params.targetSlug}",
  "title": "clear lesson title",
  "estimatedMinutes": 20,
  "learningObjectives": ["...","...","..."],
  "whatItIs": "clear beginner intro...",
  "whyItExists": "why it matters in real systems...",
  "howItIsUsed": "how developers use it step by step...",
  "conceptExplanation": "deep readable explanation...",
  "analogy": "everyday relatable analogy...",
  "internalMechanics": "under the hood memory/execution mechanics...",
  "productionContext": "real-world application & trade-offs...",
  "commonMistakes": ["...","..."],
  "bestPractices": ["...","..."],
  "keyTakeaways": ["...","..."],
  "practiceExercises": ["Hands-on exercise 1...","Hands-on exercise 2..."],
  "codeExamples": [{"language":"python","title":"Working Example","code":"print('hello')"}],
  "knowledgeCheck": [
    {"id":"q1","prompt":"...","options":[{"key":"a","label":"..."},{"key":"b","label":"..."},{"key":"c","label":"..."},{"key":"d","label":"..."}],"correctOptionKey":"a","explanation":"..."},
    ...exactly 5 questions (q1..q5)
  ]
}`,
      };
    case "course":
      return {
        system: `You are CampusGrow's course architect. ${sharedRules}`,
        user: `Create a structured course specification for "${params.topic}" (slug: "${params.targetSlug}", difficulty: "${params.difficulty ?? "beginner"}").
JSON keys: trackSlug, slug, title, description, difficulty, estimatedMinutes, objectives (array), skillsCovered (array), technologies (array), subCourseTitle, moduleTitle, topicTitle.`,
      };
    case "reference":
      return {
        system: `You are CampusGrow's technical documentation engineer. ${sharedRules}`,
        user: `Generate a searchable programming reference entry for "${params.topic}" in "${params.technology ?? "python"}" (slug: "${params.targetSlug}").
JSON keys: technologySlug, technologyName, category, slug, title, syntaxSignature, description, exampleCode, runnableRuntime ("node22"|"python312"|"html_preview"|"none"), notes.`,
      };
    case "challenge":
      return {
        system: `You are CampusGrow's competitive programming & DSA problem setter. ${sharedRules}`,
        user: `Create an original coding challenge on "${params.topic}" (slug: "${params.targetSlug}", dsaTopicSlug: "${params.technology ?? "arrays"}", difficulty: "${params.difficulty ?? "easy"}").
Both Python & Node.js starter/solution code must read stdin (or evaluate input cleanly) and print exact expected stdout. Include at least 1 visible and 2 hidden testCases.
JSON keys: slug, title, category ("dsa"|"language"|"interview"|"debugging"), dsaTopicSlug, difficulty, problemStatement, inputFormat, outputFormat, constraintsText, examples ([{input,output,explanation}]), starterCodePython, starterCodeJs, solutionCodePython, solutionCodeJs, complexityAnalysis, hints ([...]), tags ([...]), testCases ([{inputPayload,expectedStdout,description,isHidden}]).`,
      };
    case "interview":
      return {
        system: `You are CampusGrow's senior technical interviewer. ${sharedRules}`,
        user: `Create a rigorous interview preparation Q&A on "${params.topic}" in domain "${params.technology ?? "System Design"}" (difficulty: "${params.difficulty ?? "medium"}").
JSON keys: domainSlug, domainName, difficulty, question, answerSummary, keyPoints ([...]), codeExample (string|null), followUps ([...]), tags ([...]).`,
      };
    default:
      return {
        system: `You are CampusGrow's curriculum planner. ${sharedRules}`,
        user: `Plan structured educational modules for "${params.topic}" (${params.targetSlug}) as clean JSON with title, summary, and modules array.`,
      };
  }
}

export async function generateGeminiContentDraft(params: {
  actorUserId: string;
  stage: GenerationStage;
  targetSlug: string;
  topic: string;
  technology?: string;
  difficulty?: string;
  contextHint?: string;
}) {
  const apiKey = getServerEnv().GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "GEMINI_API_KEY is required on the server to run the Gemini Content Engine.",
      503,
    );
  }

  const cleanSlug = params.targetSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!cleanSlug) {
    throw new AppError("BAD_REQUEST", "Valid targetSlug is required.", 400);
  }

  const db = getDb();
  const prompt = buildStagePrompt({ ...params, targetSlug: cleanSlug });

  let lastError: unknown = null;
  let parsedJson: Record<string, unknown> | null = null;
  let usedModel = "gemini-3.5-flash-lite";

  // Bounded retries (2 attempts) respecting Gemini rate limits & transient errors
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await callGeminiProvider(apiKey, {
        systemInstruction: prompt.system,
        messages: [{ role: "user", content: prompt.user }],
        jsonMode: true,
        temperature: 0.25,
        maxTokens: 3200,
      });
      usedModel = response.modelId;
      const obj = extractJsonObject(response.text);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        parsedJson = obj as Record<string, unknown>;
        break;
      }
      throw new Error("Gemini did not return a JSON object.");
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }

  if (!parsedJson) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      lastError instanceof Error
        ? `Gemini generation failed: ${lastError.message}`
        : "Gemini content generation failed.",
      502,
    );
  }

  const existingVersions = await db
    .select({ versionNumber: contentDrafts.versionNumber })
    .from(contentDrafts)
    .where(eq(contentDrafts.targetSlug, cleanSlug))
    .orderBy(desc(contentDrafts.versionNumber))
    .limit(1);

  const nextVersion = (existingVersions[0]?.versionNumber ?? 0) + 1;
  const validation = validateGeneratedDraft(params.stage, parsedJson);
  const title =
    typeof parsedJson.title === "string"
      ? parsedJson.title
      : typeof parsedJson.question === "string"
        ? parsedJson.question.slice(0, 120)
        : params.topic;

  const [savedDraft] = await db
    .insert(contentDrafts)
    .values({
      stage: params.stage,
      targetSlug: cleanSlug,
      title,
      status: validation.valid ? "validated" : "draft",
      modelId: usedModel,
      payloadJson: parsedJson,
      validationReportJson: validation,
      versionNumber: nextVersion,
      actorUserId: params.actorUserId,
    })
    .returning();

  await db.insert(auditEvents).values({
    actorUserId: params.actorUserId,
    action: "admin.content.gemini_generate",
    targetType: "content_draft",
    targetId: savedDraft!.id,
    metadataJson: {
      stage: params.stage,
      targetSlug: cleanSlug,
      modelId: usedModel,
      valid: validation.valid,
    },
  });

  return savedDraft!;
}

export async function listContentDrafts(stage?: string) {
  const db = getDb();
  if (stage) {
    return db
      .select()
      .from(contentDrafts)
      .where(eq(contentDrafts.stage, stage))
      .orderBy(desc(contentDrafts.createdAt))
      .limit(50);
  }
  return db
    .select()
    .from(contentDrafts)
    .orderBy(desc(contentDrafts.createdAt))
    .limit(50);
}

export async function publishContentDraft(params: {
  actorUserId: string;
  draftId: string;
}) {
  const db = getDb();
  const [draft] = await db
    .select()
    .from(contentDrafts)
    .where(eq(contentDrafts.id, params.draftId));

  if (!draft) {
    throw new AppError("NOT_FOUND", "Content draft not found.", 404);
  }

  const validation = validateGeneratedDraft(
    draft.stage as GenerationStage,
    draft.payloadJson,
  );
  if (!validation.valid) {
    throw new AppError(
      "BAD_REQUEST",
      `Draft failed validation: ${validation.errors.slice(0, 2).join("; ")}`,
      400,
    );
  }

  const p = draft.payloadJson;

  if (draft.stage === "reference") {
    const data = generatedReferenceSchema.parse(p);
    await db
      .insert(programmingReferences)
      .values({
        technologySlug: data.technologySlug,
        technologyName: data.technologyName,
        category: data.category,
        slug: data.slug,
        title: data.title,
        syntaxSignature: data.syntaxSignature,
        description: data.description,
        exampleCode: data.exampleCode,
        runnableRuntime: data.runnableRuntime,
        notes: data.notes,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: programmingReferences.slug,
        set: {
          title: data.title,
          syntaxSignature: data.syntaxSignature,
          description: data.description,
          exampleCode: data.exampleCode,
          runnableRuntime: data.runnableRuntime,
          notes: data.notes,
          isPublished: true,
        },
      });
  } else if (draft.stage === "challenge") {
    const data = generatedChallengeSchema.parse(p);
    const [existing] = await db
      .select()
      .from(codingChallenges)
      .where(eq(codingChallenges.slug, data.slug));

    let challengeId = existing?.id;
    if (challengeId) {
      await db
        .update(codingChallenges)
        .set({
          title: data.title,
          problemStatement: data.problemStatement,
          inputFormat: data.inputFormat,
          outputFormat: data.outputFormat,
          constraintsText: data.constraintsText,
          examplesJson: data.examples,
          starterCodeJson: {
            python312: data.starterCodePython,
            node22: data.starterCodeJs,
          },
          solutionCodeJson: {
            python312: data.solutionCodePython,
            node22: data.solutionCodeJs,
          },
          complexityAnalysis: data.complexityAnalysis,
          hintsJson: data.hints,
          tagsJson: data.tags,
          isPublished: true,
        })
        .where(eq(codingChallenges.id, challengeId));
      await db
        .delete(challengeTestCases)
        .where(eq(challengeTestCases.challengeId, challengeId));
    } else {
      const [created] = await db
        .insert(codingChallenges)
        .values({
          slug: data.slug,
          title: data.title,
          category: data.category,
          dsaTopicSlug: data.dsaTopicSlug,
          difficulty: data.difficulty,
          problemStatement: data.problemStatement,
          inputFormat: data.inputFormat,
          outputFormat: data.outputFormat,
          constraintsText: data.constraintsText,
          examplesJson: data.examples,
          starterCodeJson: {
            python312: data.starterCodePython,
            node22: data.starterCodeJs,
          },
          solutionCodeJson: {
            python312: data.solutionCodePython,
            node22: data.solutionCodeJs,
          },
          complexityAnalysis: data.complexityAnalysis,
          hintsJson: data.hints,
          tagsJson: data.tags,
          isPublished: true,
        })
        .returning();
      challengeId = created!.id;
    }

    await db.insert(challengeTestCases).values(
      data.testCases.map((tc, i) => ({
        challengeId: challengeId!,
        inputPayload: tc.inputPayload,
        expectedStdout: tc.expectedStdout,
        description: tc.description,
        isHidden: tc.isHidden,
        sortOrder: i + 1,
      })),
    );
  } else if (draft.stage === "interview") {
    const data = generatedInterviewSchema.parse(p);
    await db.insert(interviewQuestions).values({
      domainSlug: data.domainSlug,
      domainName: data.domainName,
      difficulty: data.difficulty,
      question: data.question,
      answerSummary: data.answerSummary,
      keyPointsJson: data.keyPoints,
      codeExample: data.codeExample ?? null,
      followUpsJson: data.followUps,
      tagsJson: data.tags,
      isPublished: true,
    });
  } else if (draft.stage === "course") {
    const data = generatedCourseSchema.parse(p);
    let [track] = await db
      .select()
      .from(tracks)
      .where(eq(tracks.slug, data.trackSlug));
    if (!track) {
      [track] = await db
        .insert(tracks)
        .values({
          slug: data.trackSlug,
          title: "Core CS & Software Engineering",
          description: "Foundational and applied engineering tracks.",
          isPublished: true,
        })
        .returning();
    }

    const [course] = await db
      .insert(courses)
      .values({
        trackId: track!.id,
        slug: data.slug,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty,
        estimatedMinutes: data.estimatedMinutes,
        objectivesJson: data.objectives,
        skillsCoveredJson: data.skillsCovered,
        technologiesJson: data.technologies,
        status: "published",
        isPublished: true,
      })
      .onConflictDoNothing()
      .returning();

    if (course) {
      const [sub] = await db
        .insert(subCourses)
        .values({
          courseId: course.id,
          slug: `${data.slug}-sub`,
          title: data.subCourseTitle,
        })
        .returning();
      const [mod] = await db
        .insert(modules)
        .values({
          courseId: course.id,
          subCourseId: sub!.id,
          slug: `${data.slug}-mod-1`,
          title: data.moduleTitle,
        })
        .returning();
      await db.insert(topics).values({
        moduleId: mod!.id,
        slug: `${data.slug}-topic-1`,
        title: data.topicTitle,
      });
    }
  } else if (draft.stage === "lesson") {
    const data = generatedLessonSchema.parse(p);
    const [mod] = await db.select().from(modules).limit(1);
    if (!mod) {
      throw new AppError("CONFLICT", "Create a module before publishing a standalone lesson.", 409);
    }
    const [lessonRow] = await db
      .insert(lessons)
      .values({
        moduleId: mod.id,
        slug: `${data.slug}-${draft.versionNumber}`,
        title: data.title,
      })
      .returning();

    const [ver] = await db
      .insert(lessonVersions)
      .values({
        lessonId: lessonRow!.id,
        versionNumber: 1,
        contentJson: {
          whatItIs: data.whatItIs,
          whyItExists: data.whyItExists,
          howItIsUsed: data.howItIsUsed,
          conceptExplanation: data.conceptExplanation,
          analogy: data.analogy,
          internalMechanics: data.internalMechanics,
          productionContext: data.productionContext,
          learningObjectives: data.learningObjectives,
          commonMistakes: data.commonMistakes,
          bestPractices: data.bestPractices,
          keyTakeaways: data.keyTakeaways,
          practiceExercises: data.practiceExercises,
          estimatedMinutes: data.estimatedMinutes,
          codeExamples: data.codeExamples,
          knowledgeCheck: data.knowledgeCheck,
        },
        isPublished: true,
      })
      .returning();

    await db
      .update(lessons)
      .set({ currentVersionId: ver!.id })
      .where(eq(lessons.id, lessonRow!.id));
  } else if (draft.stage === "tutorial") {
    const slug = String(p.slug ?? draft.targetSlug);
    await db
      .insert(tutorialTracks)
      .values({
        slug,
        title: String(p.title ?? draft.title),
        category: String(p.category ?? "language"),
        summary: String(p.summary ?? draft.title),
        prerequisitesJson: Array.isArray(p.prerequisites) ? (p.prerequisites as string[]) : [],
        tocJson: Array.isArray(p.toc) ? (p.toc as Array<{ slug: string; title: string; summary: string }>) : [],
        isPublished: true,
      })
      .onConflictDoNothing();
  }

  const [updated] = await db
    .update(contentDrafts)
    .set({
      status: "published",
      approvedByUserId: params.actorUserId,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(contentDrafts.id, draft.id))
    .returning();

  await db.insert(auditEvents).values({
    actorUserId: params.actorUserId,
    action: "admin.content.publish",
    targetType: "content_draft",
    targetId: draft.id,
    metadataJson: { stage: draft.stage, targetSlug: draft.targetSlug },
  });

  return updated!;
}

import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  assessmentAttempts,
  assessmentDefinitions,
  courseSkills,
  lessonProgress,
  lessons,
  modules,
  projectSubmissions,
  projectTemplates,
  quizAttempts,
  skillProgress,
  skills,
} from "@/server/db/schema";

export type SkillProficiency =
  | "not_started"
  | "beginner"
  | "intermediate"
  | "advanced"
  | "professional";

export function deriveSkillProficiency(evidence: {
  quizPassCount: number;
  bestAssessmentScore: number;
  evaluatedProjectCount: number;
}): { proficiency: SkillProficiency; evidenceScore: number } {
  const score = Math.min(
    100,
    evidence.quizPassCount * 15 +
      Math.round(evidence.bestAssessmentScore * 0.4) +
      evidence.evaluatedProjectCount * 25,
  );

  // Never auto-award "professional" purely from quiz/lesson completions; require evaluated projects + high assessment score
  if (
    evidence.evaluatedProjectCount >= 2 &&
    evidence.bestAssessmentScore >= 85
  ) {
    return { proficiency: "professional", evidenceScore: score };
  }
  if (
    evidence.evaluatedProjectCount >= 1 &&
    evidence.bestAssessmentScore >= 70
  ) {
    return { proficiency: "advanced", evidenceScore: score };
  }
  if (evidence.quizPassCount >= 2 || evidence.bestAssessmentScore >= 60) {
    return { proficiency: "intermediate", evidenceScore: score };
  }
  if (evidence.quizPassCount >= 1 || evidence.bestAssessmentScore > 0) {
    return { proficiency: "beginner", evidenceScore: score };
  }
  return { proficiency: "not_started", evidenceScore: 0 };
}

export async function recalculateStudentSkills(userId: string) {
  const db = getDb();
  const [
    allCourseSkills,
    allLessons,
    allModules,
    quizzes,
    assessments,
    assessmentDefs,
    submissions,
    templates,
  ] = await Promise.all([
    db.select().from(courseSkills),
    db.select({ id: lessons.id, moduleId: lessons.moduleId }).from(lessons),
    db.select({ id: modules.id, courseId: modules.courseId }).from(modules),
    db.select().from(quizAttempts).where(eq(quizAttempts.userId, userId)),
    db
      .select()
      .from(assessmentAttempts)
      .where(eq(assessmentAttempts.userId, userId)),
    db.select().from(assessmentDefinitions),
    db
      .select()
      .from(projectSubmissions)
      .where(eq(projectSubmissions.userId, userId)),
    db.select().from(projectTemplates),
  ]);

  const moduleById = new Map(allModules.map((m) => [m.id, m]));
  const lessonToCourse = new Map<string, string>();
  for (const l of allLessons) {
    const mod = moduleById.get(l.moduleId);
    if (mod) lessonToCourse.set(l.id, mod.courseId);
  }

  const courseToSkills = new Map<string, string[]>();
  for (const cs of allCourseSkills) {
    const arr = courseToSkills.get(cs.courseId) ?? [];
    arr.push(cs.skillId);
    courseToSkills.set(cs.courseId, arr);
  }

  const assessmentDefById = new Map(assessmentDefs.map((d) => [d.id, d]));
  const templateById = new Map(templates.map((t) => [t.id, t]));

  const evidenceBySkill = new Map<
    string,
    {
      quizPassCount: number;
      bestAssessmentScore: number;
      evaluatedProjectCount: number;
    }
  >();

  const ensureSkill = (skillId: string) => {
    let entry = evidenceBySkill.get(skillId);
    if (!entry) {
      entry = {
        quizPassCount: 0,
        bestAssessmentScore: 0,
        evaluatedProjectCount: 0,
      };
      evidenceBySkill.set(skillId, entry);
    }
    return entry;
  };

  for (const q of quizzes) {
    if (!q.passed) continue;
    const courseId = lessonToCourse.get(q.lessonId);
    if (!courseId) continue;
    for (const skillId of courseToSkills.get(courseId) ?? []) {
      ensureSkill(skillId).quizPassCount += 1;
    }
  }

  for (const a of assessments) {
    const def = assessmentDefById.get(a.assessmentId);
    const courseId = def?.courseId;
    if (!courseId) continue;
    for (const skillId of courseToSkills.get(courseId) ?? []) {
      const entry = ensureSkill(skillId);
      entry.bestAssessmentScore = Math.max(
        entry.bestAssessmentScore,
        a.score ?? 0,
      );
    }
  }

  for (const s of submissions) {
    if (s.status !== "evaluated") continue;
    const tpl = templateById.get(s.templateId);
    if (!tpl?.courseId) continue;
    for (const skillId of courseToSkills.get(tpl.courseId) ?? []) {
      ensureSkill(skillId).evaluatedProjectCount += 1;
    }
  }

  const now = new Date();
  for (const [skillId, evidence] of evidenceBySkill.entries()) {
    const derived = deriveSkillProficiency(evidence);
    await db
      .insert(skillProgress)
      .values({
        userId,
        skillId,
        proficiency: derived.proficiency,
        evidenceScore: derived.evidenceScore,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [skillProgress.userId, skillProgress.skillId],
        set: {
          proficiency: derived.proficiency,
          evidenceScore: derived.evidenceScore,
          updatedAt: now,
        },
      });
  }
}

export async function getStudentSkillIntelligence(userId: string) {
  const db = getDb();
  const [allSkills, savedProgress, quizzes, assessments, submissions, lessonsDone] =
    await Promise.all([
      db.select().from(skills),
      db
        .select()
        .from(skillProgress)
        .where(eq(skillProgress.userId, userId)),
      db.select().from(quizAttempts).where(eq(quizAttempts.userId, userId)),
      db
        .select()
        .from(assessmentAttempts)
        .where(eq(assessmentAttempts.userId, userId)),
      db
        .select()
        .from(projectSubmissions)
        .where(eq(projectSubmissions.userId, userId)),
      db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)),
    ]);

  const savedBySkill = new Map(savedProgress.map((p) => [p.skillId, p]));
  const quizPassCount = quizzes.filter((q) => q.passed).length;
  const bestAssessmentScore = assessments.reduce(
    (max, a) => Math.max(max, a.score ?? 0),
    0,
  );
  const evaluatedProjectCount = submissions.filter(
    (s) => s.status === "evaluated",
  ).length;

  const derivedGlobal = deriveSkillProficiency({
    quizPassCount,
    bestAssessmentScore,
    evaluatedProjectCount,
  });

  const rows = allSkills.map((skill) => {
    const saved = savedBySkill.get(skill.id);
    return {
      ...skill,
      proficiency: saved?.proficiency ?? "not_started",
      evidenceScore: saved?.evidenceScore ?? 0,
    };
  });

  return {
    skills: rows,
    summary: {
      totalSkills: allSkills.length,
      completedLessons: lessonsDone.filter((l) => l.status === "completed")
        .length,
      passedQuizzes: quizPassCount,
      bestAssessmentScore,
      submittedProjects: submissions.length,
      readinessBand: derivedGlobal.proficiency,
    },
  };
}

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  assessmentAttempts,
  assessmentDefinitions,
  challengeSubmissions,
  exerciseSubmissions,
  interactiveExercises,
  lessonProgress,
  projectSubmissions,
  projects,
  quizAttempts,
  skillProgress,
  skills,
} from "@/server/db/schema";
import { getStudentRoadmap } from "./career-service";
import {
  getCareerProfileDetail,
  listCareerDomainsAndRoles,
} from "./curriculum-engine";
import { getStudentProfile } from "./profile-service";

export type LearningStageStatus =
  | "completed"
  | "in_progress"
  | "upcoming"
  | "locked";

export interface CareerTrackLessonItem {
  id: string;
  slug: string;
  title: string;
  completed: boolean;
  quizPassed: boolean;
  href: string;
}

export interface CareerTrackCourseItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  completedLessons: number;
  totalLessons: number;
  completed: boolean;
  skillsCovered: string[];
  topics: string[];
  lessons: CareerTrackLessonItem[];
  href: string;
}

export interface CareerTrackProjectItem {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  description: string;
  completed: boolean;
  href: string;
}

export interface CareerTrackStage {
  levelNumber: number;
  title: string;
  description: string;
  status: LearningStageStatus;
  topics: string[];
  skillsToAcquire: string[];
  courses: CareerTrackCourseItem[];
  projects: CareerTrackProjectItem[];
  totalLessons: number;
  completedLessons: number;
  quizzesPassed: number;
  totalQuizzes: number;
  exercisesCompleted: number;
  totalExercises: number;
  completionPercent: number;
  href: string;
}

export interface CareerTrackOption {
  slug: string;
  title: string;
  family: string;
  difficulty: string;
  estimatedWeeks: number;
}

export interface CareerTrackPayload {
  hasCareerGoal: boolean;
  careerGoal: {
    id: string;
    slug: string;
    title: string;
    family: string;
    domainName: string | null;
    difficulty: string;
    estimatedWeeks: number;
    summary: string;
  } | null;
  overview: {
    academicYear: number | null;
    semester: number | null;
    graduationYear: number | null;
    currentLearningLevel: string;
    currentLearningStage: string;
    overallCompletionPercent: number;
    lessonsCompleted: number;
    totalLessons: number;
    coursesCompleted: number;
    totalCourses: number;
    quizzesAttempted: number;
    quizzesPassed: number;
    averageQuizScore: number | null;
    exercisesCompleted: number;
    challengesSolved: number;
    projectsCompleted: number;
    totalRoleProjects: number;
    skillsAcquired: string[];
    skillsRemaining: string[];
  };
  stages: CareerTrackStage[];
  continueJourney: {
    title: string;
    subtitle: string;
    ctaLabel: string;
    href: string;
    stageTitle: string | null;
  };
  availableRoles: CareerTrackOption[];
}

export function deriveStageStatuses(
  stageMetrics: Array<{
    totalUnits: number;
    completedUnits: number;
  }>,
): LearningStageStatus[] {
  let firstIncompleteIdx = -1;
  for (let i = 0; i < stageMetrics.length; i++) {
    const m = stageMetrics[i]!;
    const done = m.totalUnits > 0 && m.completedUnits >= m.totalUnits;
    if (!done) {
      firstIncompleteIdx = i;
      break;
    }
  }

  return stageMetrics.map((m, idx) => {
    const done = m.totalUnits > 0 && m.completedUnits >= m.totalUnits;
    if (done) {
      return "completed";
    }
    if (m.completedUnits > 0 || idx === firstIncompleteIdx) {
      return "in_progress";
    }
    if (firstIncompleteIdx !== -1 && idx === firstIncompleteIdx + 1) {
      return "upcoming";
    }
    return "locked";
  });
}

export async function getStudentCareerTrack(
  userId: string,
  email: string,
): Promise<CareerTrackPayload> {
  const db = getDb();

  const [
    profile,
    roadmap,
    catalog,
    lessonProgRows,
    quizRows,
    exerciseSubRows,
    allExercises,
    challengeSubRows,
    assessmentRows,
    projectSubRows,
    studioProjectRows,
    skillProgressRows,
  ] = await Promise.all([
    getStudentProfile(userId, email),
    getStudentRoadmap(userId),
    listCareerDomainsAndRoles({ page: 1, limit: 100 }),
    db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)),
    db.select().from(quizAttempts).where(eq(quizAttempts.userId, userId)),
    db
      .select()
      .from(exerciseSubmissions)
      .where(eq(exerciseSubmissions.userId, userId)),
    db
      .select({
        id: interactiveExercises.id,
        lessonId: interactiveExercises.lessonId,
      })
      .from(interactiveExercises)
      .where(eq(interactiveExercises.isPublished, true)),
    db
      .select()
      .from(challengeSubmissions)
      .where(eq(challengeSubmissions.userId, userId)),
    db
      .select({
        score: assessmentAttempts.score,
        maxScore: assessmentAttempts.maxScore,
        status: assessmentAttempts.status,
        assessmentId: assessmentAttempts.assessmentId,
        title: assessmentDefinitions.title,
      })
      .from(assessmentAttempts)
      .innerJoin(
        assessmentDefinitions,
        eq(assessmentAttempts.assessmentId, assessmentDefinitions.id),
      )
      .where(eq(assessmentAttempts.userId, userId))
      .orderBy(asc(assessmentAttempts.startedAt)),
    db
      .select()
      .from(projectSubmissions)
      .where(eq(projectSubmissions.userId, userId)),
    db
      .select({ id: projects.id, archivedAt: projects.archivedAt })
      .from(projects)
      .where(eq(projects.userId, userId)),
    db
      .select({
        skillId: skillProgress.skillId,
        proficiency: skillProgress.proficiency,
        name: skills.name,
        slug: skills.slug,
      })
      .from(skillProgress)
      .innerJoin(skills, eq(skillProgress.skillId, skills.id))
      .where(eq(skillProgress.userId, userId)),
  ]);

  const availableRoles: CareerTrackOption[] = catalog.roles.map((r) => ({
    slug: r.slug,
    title: r.title,
    family: r.family,
    difficulty: r.difficulty,
    estimatedWeeks: r.estimatedWeeks,
  }));

  const completedLessonIds = new Set(
    lessonProgRows
      .filter((r) => r.status === "completed")
      .map((r) => r.lessonId),
  );
  const passedQuizLessonIds = new Set(
    quizRows.filter((q) => q.passed).map((q) => q.lessonId),
  );
  const solvedExerciseIds = new Set(
    exerciseSubRows.filter((e) => e.isCorrect).map((e) => e.exerciseId),
  );
  const solvedChallengeIds = new Set(
    challengeSubRows.filter((c) => c.status === "passed").map((c) => c.challengeId),
  );
  const submittedTemplateIds = new Set(
    projectSubRows.map((p) => p.templateId),
  );
  const activeStudioProjectsCount = studioProjectRows.filter(
    (p) => p.archivedAt === null,
  ).length;

  const scoredAssessments = assessmentRows.filter(
    (r) => typeof r.score === "number",
  );
  const avgQuizScore =
    quizRows.length > 0
      ? Math.round(
          quizRows.reduce((acc, row) => {
            const pct =
              row.totalQuestions > 0
                ? (row.score / row.totalQuestions) * 100
                : 0;
            return acc + pct;
          }, 0) / quizRows.length,
        )
      : scoredAssessments.length > 0
        ? Math.round(
            scoredAssessments.reduce((acc, r) => {
              const pct =
                r.maxScore && r.maxScore > 0
                  ? ((r.score ?? 0) / r.maxScore) * 100
                  : (r.score ?? 0);
              return acc + pct;
            }, 0) / scoredAssessments.length,
          )
        : null;

  const acquiredFromDb = skillProgressRows
    .filter((s) => s.proficiency !== "not_started")
    .map((s) => s.name);

  if (!roadmap) {
    return {
      hasCareerGoal: false,
      careerGoal: null,
      overview: {
        academicYear: profile?.yearOfStudy ?? null,
        semester: profile?.semester ?? null,
        graduationYear: profile?.graduationYear ?? null,
        currentLearningLevel: "Select a Career Goal",
        currentLearningStage: "No active track selected yet",
        overallCompletionPercent: 0,
        lessonsCompleted: completedLessonIds.size,
        totalLessons: 0,
        coursesCompleted: 0,
        totalCourses: 0,
        quizzesAttempted: quizRows.length,
        quizzesPassed: quizRows.filter((q) => q.passed).length,
        averageQuizScore: avgQuizScore,
        exercisesCompleted: solvedExerciseIds.size,
        challengesSolved: solvedChallengeIds.size,
        projectsCompleted:
          submittedTemplateIds.size + activeStudioProjectsCount,
        totalRoleProjects: 0,
        skillsAcquired: Array.from(
          new Set([...acquiredFromDb, ...(profile?.skills ?? [])]),
        ),
        skillsRemaining: [],
      },
      stages: [],
      continueJourney: {
        title: "Choose Your Career Track",
        subtitle:
          "Pick a target career goal below to unlock your 5-level roadmap and step-by-step lessons.",
        ctaLabel: "Explore Careers",
        href: "/careers",
        stageTitle: null,
      },
      availableRoles,
    };
  }

  const detail = await getCareerProfileDetail(roadmap.roleSlug);
  const exercisesByLesson = new Map<string, string[]>();
  for (const ex of allExercises) {
    if (!ex.lessonId) continue;
    const arr = exercisesByLesson.get(ex.lessonId) ?? [];
    arr.push(ex.id);
    exercisesByLesson.set(ex.lessonId, arr);
  }

  const roleProjects = detail.projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    description: p.description,
    completed: submittedTemplateIds.has(p.id),
    href: `/projects?template=${encodeURIComponent(p.slug)}`,
  }));

  const curriculumLevels = detail.curriculum?.levels ?? [];
  const rawStages = curriculumLevels.map((lvl, lvlIdx) => {
    const stageCourses: CareerTrackCourseItem[] = lvl.courses.map((course) => {
      const courseLessons: CareerTrackLessonItem[] = [];
      const topicTitles: string[] = [];

      for (const mod of course.modules) {
        for (const t of mod.topics) {
          topicTitles.push(t.title);
        }
        for (const l of mod.lessons) {
          courseLessons.push({
            id: l.id,
            slug: l.slug,
            title: l.title,
            completed: completedLessonIds.has(l.id),
            quizPassed: passedQuizLessonIds.has(l.id),
            href: `/lessons/${l.id}`,
          });
        }
      }

      const completedLessons = courseLessons.filter((l) => l.completed).length;
      const totalLessons = courseLessons.length;
      return {
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        difficulty: course.difficulty,
        estimatedMinutes: course.estimatedMinutes,
        completedLessons,
        totalLessons,
        completed: totalLessons > 0 && completedLessons >= totalLessons,
        skillsCovered: course.skillsCovered,
        topics: Array.from(new Set(topicTitles)).slice(0, 8),
        lessons: courseLessons,
        href: `/curriculum?course=${encodeURIComponent(course.slug)}`,
      };
    });

    const stageLessons = stageCourses.flatMap((c) => c.lessons);
    const totalLessons = stageLessons.length;
    const completedLessons = stageLessons.filter((l) => l.completed).length;
    const quizzesPassed = stageLessons.filter((l) => l.quizPassed).length;
    const stageExerciseIds = stageLessons.flatMap(
      (l) => exercisesByLesson.get(l.id) ?? [],
    );
    const exercisesCompleted = stageExerciseIds.filter((id) =>
      solvedExerciseIds.has(id),
    ).length;

    // Distribute role projects naturally into practical levels (levels 4-5 or last level)
    const isFinalLevel = lvlIdx === curriculumLevels.length - 1;
    const matchingProjects = roleProjects.filter((p) => {
      if (lvl.levelNumber <= 2) return p.difficulty === "beginner";
      if (lvl.levelNumber === 3) return p.difficulty === "intermediate";
      if (lvl.levelNumber === 4)
        return p.difficulty === "advanced" || p.difficulty === "professional";
      return isFinalLevel;
    });

    const stageTopics = Array.from(
      new Set(stageCourses.flatMap((c) => c.topics)),
    ).slice(0, 10);
    const stageSkills = Array.from(
      new Set(stageCourses.flatMap((c) => c.skillsCovered)),
    );

    const totalUnits =
      totalLessons + stageExerciseIds.length + matchingProjects.length;
    const completedUnits =
      completedLessons +
      exercisesCompleted +
      matchingProjects.filter((p) => p.completed).length;

    const completionPercent =
      totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

    return {
      levelNumber: lvl.levelNumber,
      title: lvl.title,
      description: lvl.purpose,
      topics: stageTopics,
      skillsToAcquire: stageSkills,
      courses: stageCourses,
      projects: matchingProjects,
      totalLessons,
      completedLessons,
      quizzesPassed,
      totalQuizzes: totalLessons,
      exercisesCompleted,
      totalExercises: stageExerciseIds.length,
      completionPercent,
      totalUnits,
      completedUnits,
      href: `/curriculum?level=${lvl.levelNumber}`,
    };
  });

  const statuses = deriveStageStatuses(
    rawStages.map((s) => ({
      totalUnits: s.totalUnits,
      completedUnits: s.completedUnits,
    })),
  );

  const stages: CareerTrackStage[] = rawStages.map((stage, i) => ({
    levelNumber: stage.levelNumber,
    title: stage.title,
    description: stage.description,
    status: statuses[i] ?? "locked",
    topics: stage.topics,
    skillsToAcquire: stage.skillsToAcquire,
    courses: stage.courses,
    projects: stage.projects,
    totalLessons: stage.totalLessons,
    completedLessons: stage.completedLessons,
    quizzesPassed: stage.quizzesPassed,
    totalQuizzes: stage.totalQuizzes,
    exercisesCompleted: stage.exercisesCompleted,
    totalExercises: stage.totalExercises,
    completionPercent: stage.completionPercent,
    href: stage.href,
  }));

  const allStageCourses = stages.flatMap((s) => s.courses);
  const allStageLessons = allStageCourses.flatMap((c) => c.lessons);
  const totalLessons = allStageLessons.length;
  const lessonsCompleted = allStageLessons.filter((l) => l.completed).length;
  const totalCourses = allStageCourses.length;
  const coursesCompleted = allStageCourses.filter((c) => c.completed).length;

  const totalActivities = totalLessons + roleProjects.length;
  const completedActivities =
    lessonsCompleted + roleProjects.filter((p) => p.completed).length;
  const overallCompletionPercent =
    totalActivities > 0
      ? Math.round((completedActivities / totalActivities) * 100)
      : 0;

  const acquiredSet = new Set<string>([
    ...acquiredFromDb.map((s) => s.toLowerCase()),
    ...(profile?.skills ?? []).map((s) => s.toLowerCase()),
  ]);

  // Also credit skills explicitly covered by completed courses
  for (const c of allStageCourses) {
    if (c.completed) {
      for (const sk of c.skillsCovered) {
        acquiredSet.add(sk.toLowerCase());
      }
    }
  }

  const requiredSkillNames = detail.role.skills.map((s) => s.name);
  const skillsAcquiredSet = new Map<string, string>();
  for (const name of [...acquiredFromDb, ...(profile?.skills ?? [])]) {
    if (name.trim()) {
      skillsAcquiredSet.set(name.trim().toLowerCase(), name.trim());
    }
  }
  for (const name of requiredSkillNames) {
    if (acquiredSet.has(name.toLowerCase())) {
      skillsAcquiredSet.set(name.toLowerCase(), name);
    }
  }

  const skillsAcquired = Array.from(skillsAcquiredSet.values());
  const skillsRemaining = requiredSkillNames.filter(
    (name) => !acquiredSet.has(name.toLowerCase()),
  );

  const activeStage =
    stages.find((s) => s.status === "in_progress") ??
    stages.find((s) => s.status === "upcoming") ??
    stages[stages.length - 1] ??
    null;

  // Continue My Journey target
  let continueJourney: CareerTrackPayload["continueJourney"] = {
    title: "Explore Learning Curriculum",
    subtitle: "Open your guided modules to continue building mastery.",
    ctaLabel: "Continue My Journey",
    href: "/curriculum",
    stageTitle: activeStage?.title ?? null,
  };

  let foundNextLesson = false;
  for (const stage of stages) {
    for (const course of stage.courses) {
      const nextLesson = course.lessons.find((l) => !l.completed);
      if (nextLesson) {
        continueJourney = {
          title: nextLesson.title,
          subtitle: `${lessonsCompleted === 0 ? "Start First Lesson • " : ""}Level ${stage.levelNumber}: ${course.title}`,
          ctaLabel: "Continue My Journey",
          href: nextLesson.href,
          stageTitle: stage.title,
        };
        foundNextLesson = true;
        break;
      }
    }
    if (foundNextLesson) break;
  }

  if (!foundNextLesson) {
    const nextProject = roleProjects.find((p) => !p.completed);
    if (nextProject) {
      continueJourney = {
        title: nextProject.title,
        subtitle: `Apply your ${detail.role.title} skills in a real project`,
        ctaLabel: "Continue to Project",
        href: nextProject.href,
        stageTitle: activeStage?.title ?? null,
      };
    } else if (totalLessons > 0 && lessonsCompleted >= totalLessons) {
      continueJourney = {
        title: "Career Readiness Assessment",
        subtitle: `Verify mastery across your ${detail.role.title} track`,
        ctaLabel: "Take Readiness Assessment",
        href: "/assessments",
        stageTitle: activeStage?.title ?? null,
      };
    }
  }

  return {
    hasCareerGoal: true,
    careerGoal: {
      id: detail.role.id,
      slug: detail.role.slug,
      title: detail.role.title,
      family: detail.role.family,
      domainName: detail.role.domain?.name ?? null,
      difficulty: detail.role.difficulty,
      estimatedWeeks: detail.role.estimatedWeeks,
      summary: detail.role.summary,
    },
    overview: {
      academicYear: profile?.yearOfStudy ?? null,
      semester: profile?.semester ?? null,
      graduationYear: profile?.graduationYear ?? null,
      currentLearningLevel: activeStage
        ? `Level ${activeStage.levelNumber} of ${stages.length}`
        : "Completed",
      currentLearningStage: activeStage?.title ?? "Track Completed",
      overallCompletionPercent,
      lessonsCompleted,
      totalLessons,
      coursesCompleted,
      totalCourses,
      quizzesAttempted: quizRows.length,
      quizzesPassed: quizRows.filter((q) => q.passed).length,
      averageQuizScore: avgQuizScore,
      exercisesCompleted: solvedExerciseIds.size,
      challengesSolved: solvedChallengeIds.size,
      projectsCompleted: submittedTemplateIds.size + activeStudioProjectsCount,
      totalRoleProjects: roleProjects.length,
      skillsAcquired,
      skillsRemaining,
    },
    stages,
    continueJourney,
    availableRoles,
  };
}

import { eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { accountDeleteSchema } from "@/lib/validation/schemas";
import { getDb } from "@/server/db";
import {
  assessmentAttempts,
  bookmarks,
  learningActivity,
  learningRoadmaps,
  lessonProgress,
  mentorConversations,
  notifications,
  onboardingResponses,
  profiles,
  projectFiles,
  projectSubmissions,
  projects,
  quizAttempts,
  roleDiscoveryResults,
  sessions,
  skillProgress,
  userPreferences,
  userRoleSelections,
  users,
} from "@/server/db/schema";
import { deleteUserStorageFolder } from "@/server/storage/project-storage";

export async function exportStudentAccountData(userId: string) {
  const db = getDb();
  const [
    userRows,
    profileRows,
    preferenceRows,
    onboardingRows,
    discoveryRows,
    roleSelections,
    roadmaps,
    progress,
    quizzes,
    assessments,
    skills,
    userBookmarks,
    activity,
    userProjects,
    files,
    submissions,
    conversations,
    userNotifications,
  ] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId)),
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId)),
    db
      .select()
      .from(onboardingResponses)
      .where(eq(onboardingResponses.userId, userId)),
    db
      .select()
      .from(roleDiscoveryResults)
      .where(eq(roleDiscoveryResults.userId, userId)),
    db
      .select()
      .from(userRoleSelections)
      .where(eq(userRoleSelections.userId, userId)),
    db
      .select()
      .from(learningRoadmaps)
      .where(eq(learningRoadmaps.userId, userId)),
    db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId)),
    db.select().from(quizAttempts).where(eq(quizAttempts.userId, userId)),
    db
      .select()
      .from(assessmentAttempts)
      .where(eq(assessmentAttempts.userId, userId)),
    db.select().from(skillProgress).where(eq(skillProgress.userId, userId)),
    db.select().from(bookmarks).where(eq(bookmarks.userId, userId)),
    db
      .select()
      .from(learningActivity)
      .where(eq(learningActivity.userId, userId)),
    db.select().from(projects).where(eq(projects.userId, userId)),
    db.select().from(projectFiles).where(eq(projectFiles.userId, userId)),
    db
      .select()
      .from(projectSubmissions)
      .where(eq(projectSubmissions.userId, userId)),
    db
      .select()
      .from(mentorConversations)
      .where(eq(mentorConversations.userId, userId)),
    db.select().from(notifications).where(eq(notifications.userId, userId)),
  ]);

  if (!userRows[0]) {
    throw new AppError("NOT_FOUND", "Account not found.", 404);
  }

  return {
    exportedAt: new Date().toISOString(),
    account: userRows[0],
    profile: profileRows[0] ?? null,
    preferences: preferenceRows[0] ?? null,
    onboardingResponses: onboardingRows,
    roleDiscoveryResults: discoveryRows,
    roleSelections,
    roadmaps,
    lessonProgress: progress,
    quizAttempts: quizzes,
    assessmentAttempts: assessments,
    skillProgress: skills,
    bookmarks: userBookmarks,
    learningActivity: activity,
    projects: userProjects,
    projectFiles: files,
    projectSubmissions: submissions,
    mentorConversations: conversations,
    notifications: userNotifications,
  };
}

export async function deleteStudentAccount(params: {
  userId: string;
  sessionEmail: string;
  input: unknown;
}) {
  const parsed = accountDeleteSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ??
        'Provide your email and type "DELETE" to confirm permanent deletion.',
      400,
    );
  }

  if (
    parsed.data.confirmEmail.toLowerCase() !==
    params.sessionEmail.toLowerCase()
  ) {
    throw new AppError(
      "FORBIDDEN",
      "Confirmation email does not match your signed-in account.",
      403,
    );
  }

  const db = getDb();
  const deleted = await db.transaction(async (tx) => {
    await tx.delete(sessions).where(eq(sessions.userId, params.userId));
    const [row] = await tx
      .delete(users)
      .where(eq(users.id, params.userId))
      .returning({ id: users.id });
    return row ?? null;
  });

  if (!deleted) {
    throw new AppError("NOT_FOUND", "Account not found.", 404);
  }

  await deleteUserStorageFolder(params.userId).catch(() => {});

  return { deletedUserId: deleted.id };
}

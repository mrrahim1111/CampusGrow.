import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { profiles, userPreferences, users } from "@/server/db/schema";

export async function findUserAvatar(userId: string) {
  const db = getDb();
  const [row] = await db
    .select({ image: users.image })
    .from(users)
    .where(eq(users.id, userId));
  return row?.image ?? null;
}

export async function updateUserAvatar(userId: string, image: string | null) {
  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ image, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({ image: users.image });
  return updated?.image ?? null;
}

export async function findProfileByUserId(userId: string) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId));
  return profile ?? null;
}

export async function upsertProfile(data: {
  userId: string;
  fullName: string;
  dateOfBirth: string;
  branch: string;
  college: string;
  yearOfStudy: number;
  semester: number;
  graduationYear?: number | null;
  skillsJson?: string[];
  interestsJson?: string[];
  onboardingStep?: "profile" | "role" | "completed";
}) {
  const db = getDb();
  const now = new Date();
  const [saved] = await db.transaction(async (tx) => {
    const rows = await tx
      .insert(profiles)
      .values({
        userId: data.userId,
        fullName: data.fullName,
        dateOfBirth: data.dateOfBirth,
        branch: data.branch,
        college: data.college,
        yearOfStudy: data.yearOfStudy,
        semester: data.semester,
        graduationYear: data.graduationYear ?? null,
        skillsJson: data.skillsJson ?? [],
        interestsJson: data.interestsJson ?? [],
        onboardingStep: data.onboardingStep ?? "role",
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          fullName: data.fullName,
          dateOfBirth: data.dateOfBirth,
          branch: data.branch,
          college: data.college,
          yearOfStudy: data.yearOfStudy,
          semester: data.semester,
          ...(data.graduationYear !== undefined
            ? { graduationYear: data.graduationYear }
            : {}),
          ...(data.skillsJson !== undefined
            ? { skillsJson: data.skillsJson }
            : {}),
          ...(data.interestsJson !== undefined
            ? { interestsJson: data.interestsJson }
            : {}),
          ...(data.onboardingStep ? { onboardingStep: data.onboardingStep } : {}),
          updatedAt: now,
        },
      })
      .returning();

    // Sync users.name so dashboard greeting & auth header immediately reflect profile edits
    await tx
      .update(users)
      .set({ name: data.fullName, updatedAt: now })
      .where(eq(users.id, data.userId));

    return rows;
  });

  return saved!;
}

export async function updateOnboardingStep(
  userId: string,
  step: "profile" | "role" | "completed",
) {
  const db = getDb();
  await db
    .update(profiles)
    .set({ onboardingStep: step, updatedAt: new Date() })
    .where(eq(profiles.userId, userId));
}

export async function findPreferencesByUserId(userId: string) {
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId));
  return prefs ?? null;
}

export async function upsertPreferences(
  userId: string,
  patch: {
    theme?: "light" | "dark" | "system";
    learningPace?: "light" | "steady" | "intensive";
    emailNotifications?: boolean;
    mentorHistoryEnabled?: boolean;
    remindersEnabled?: boolean;
    preferredStudyTime?: string;
    dailyStudyMinutes?: number;
    weeklyGoalHours?: number;
    preferredStudyDaysJson?: string[];
  },
) {
  const db = getDb();
  const now = new Date();
  const [saved] = await db
    .insert(userPreferences)
    .values({
      userId,
      theme: patch.theme ?? "light",
      learningPace: patch.learningPace ?? "steady",
      emailNotifications: patch.emailNotifications ?? true,
      mentorHistoryEnabled: patch.mentorHistoryEnabled ?? true,
      remindersEnabled: patch.remindersEnabled ?? false,
      preferredStudyTime: patch.preferredStudyTime ?? "19:00",
      dailyStudyMinutes: patch.dailyStudyMinutes ?? 45,
      weeklyGoalHours: patch.weeklyGoalHours ?? 6,
      preferredStudyDaysJson: patch.preferredStudyDaysJson ?? [
        "Mon",
        "Wed",
        "Fri",
        "Sat",
      ],
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        ...patch,
        updatedAt: now,
      },
    })
    .returning();

  return saved!;
}

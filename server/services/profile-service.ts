import { calculateAgeFromDob } from "@/lib/validation/age";
import {
  preferencesUpdateSchema,
  profileImageSchema,
  profileUpsertSchema,
} from "@/lib/validation/schemas";
import { AppError } from "@/lib/errors";
import {
  findPreferencesByUserId,
  findProfileByUserId,
  findUserAvatar,
  updateUserAvatar,
  upsertPreferences,
  upsertProfile,
} from "@/server/db/repositories/profile-repository";
import { getStudentRoadmap, selectTargetRole } from "./career-service";

export async function getUserAvatar(userId: string) {
  return findUserAvatar(userId);
}

export async function saveUserAvatar(userId: string, input: unknown) {
  const parsed = profileImageSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid profile picture.",
      400,
    );
  }
  return updateUserAvatar(userId, parsed.data.image);
}

function serializeProfile(
  profile: NonNullable<Awaited<ReturnType<typeof findProfileByUserId>>>,
  email: string,
  careerGoal: { roleSlug: string; roleTitle: string } | null,
) {
  return {
    userId: profile.userId,
    email,
    fullName: profile.fullName,
    dateOfBirth: profile.dateOfBirth,
    age: calculateAgeFromDob(profile.dateOfBirth),
    branch: profile.branch,
    college: profile.college,
    yearOfStudy: profile.yearOfStudy,
    semester: profile.semester,
    graduationYear: profile.graduationYear ?? null,
    skills: profile.skillsJson ?? [],
    interests: profile.interestsJson ?? [],
    careerGoalSlug: careerGoal?.roleSlug ?? null,
    careerGoalTitle: careerGoal?.roleTitle ?? null,
    onboardingStep: profile.onboardingStep,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

function serializePreferences(
  prefs: NonNullable<Awaited<ReturnType<typeof findPreferencesByUserId>>>,
) {
  return {
    userId: prefs.userId,
    theme: prefs.theme,
    learningPace: prefs.learningPace as "light" | "steady" | "intensive",
    emailNotifications: prefs.emailNotifications,
    mentorHistoryEnabled: prefs.mentorHistoryEnabled,
    remindersEnabled: prefs.remindersEnabled,
    preferredStudyTime: prefs.preferredStudyTime,
    dailyStudyMinutes: prefs.dailyStudyMinutes,
    weeklyGoalHours: prefs.weeklyGoalHours,
    preferredStudyDays: prefs.preferredStudyDaysJson ?? [
      "Mon",
      "Wed",
      "Fri",
      "Sat",
    ],
    updatedAt: prefs.updatedAt.toISOString(),
  };
}

export async function getStudentProfile(userId: string, email: string) {
  const [profile, roadmap] = await Promise.all([
    findProfileByUserId(userId),
    getStudentRoadmap(userId),
  ]);
  if (!profile) {
    return null;
  }

  return serializeProfile(
    profile,
    email,
    roadmap
      ? { roleSlug: roadmap.roleSlug, roleTitle: roadmap.roleTitle }
      : null,
  );
}

export async function saveStudentProfile(
  userId: string,
  email: string,
  input: unknown,
) {
  const parsed = profileUpsertSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid profile input.",
      400,
    );
  }

  const [existing, currentRoadmap] = await Promise.all([
    findProfileByUserId(userId),
    getStudentRoadmap(userId),
  ]);
  const nextStep =
    existing?.onboardingStep === "completed" ? "completed" : "role";

  const saved = await upsertProfile({
    userId,
    fullName: parsed.data.fullName,
    dateOfBirth: parsed.data.dateOfBirth,
    branch: parsed.data.branch,
    college: parsed.data.college,
    yearOfStudy: parsed.data.yearOfStudy,
    semester: parsed.data.semester,
    graduationYear:
      parsed.data.graduationYear !== undefined
        ? parsed.data.graduationYear
        : existing?.graduationYear ?? null,
    skillsJson:
      parsed.data.skills !== undefined
        ? Array.from(new Set(parsed.data.skills.map((s) => s.trim()).filter(Boolean)))
        : existing?.skillsJson ?? [],
    interestsJson:
      parsed.data.interests !== undefined
        ? Array.from(
            new Set(parsed.data.interests.map((s) => s.trim()).filter(Boolean)),
          )
        : existing?.interestsJson ?? [],
    onboardingStep: nextStep,
  });

  let activeCareer = currentRoadmap
    ? { roleSlug: currentRoadmap.roleSlug, roleTitle: currentRoadmap.roleTitle }
    : null;

  if (
    parsed.data.careerGoalSlug &&
    parsed.data.careerGoalSlug !== currentRoadmap?.roleSlug
  ) {
    const selected = await selectTargetRole(userId, {
      roleSlug: parsed.data.careerGoalSlug,
      selectionSource: "direct",
    });
    activeCareer = {
      roleSlug: selected.role.slug,
      roleTitle: selected.role.title,
    };
  }

  return serializeProfile(saved, email, activeCareer);
}

export async function getStudentPreferences(userId: string) {
  const prefs = await findPreferencesByUserId(userId);
  if (prefs) {
    return serializePreferences(prefs);
  }
  const created = await upsertPreferences(userId, {});
  return serializePreferences(created);
}

export async function updateStudentPreferences(userId: string, input: unknown) {
  const parsed = preferencesUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid preferences input.",
      400,
    );
  }
  const { preferredStudyDays, ...rest } = parsed.data;
  const saved = await upsertPreferences(userId, {
    ...rest,
    ...(preferredStudyDays !== undefined
      ? { preferredStudyDaysJson: preferredStudyDays }
      : {}),
  });
  return serializePreferences(saved);
}

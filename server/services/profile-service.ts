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

export async function getStudentProfile(userId: string, email: string) {
  const profile = await findProfileByUserId(userId);
  if (!profile) {
    return null;
  }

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
    onboardingStep: profile.onboardingStep,
    updatedAt: profile.updatedAt.toISOString(),
  };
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

  const existing = await findProfileByUserId(userId);
  const nextStep =
    existing?.onboardingStep === "completed" ? "completed" : "role";

  const saved = await upsertProfile({
    userId,
    ...parsed.data,
    onboardingStep: nextStep,
  });

  return {
    userId: saved.userId,
    email,
    fullName: saved.fullName,
    dateOfBirth: saved.dateOfBirth,
    age: calculateAgeFromDob(saved.dateOfBirth),
    branch: saved.branch,
    college: saved.college,
    yearOfStudy: saved.yearOfStudy,
    semester: saved.semester,
    onboardingStep: saved.onboardingStep,
    updatedAt: saved.updatedAt.toISOString(),
  };
}

export async function getStudentPreferences(userId: string) {
  const prefs = await findPreferencesByUserId(userId);
  if (prefs) {
    return prefs;
  }
  return upsertPreferences(userId, {});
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
  return upsertPreferences(userId, parsed.data);
}

import type { CareerTrackPayload } from "@/server/services/career-track-service";

export type { CareerTrackPayload };

export type StudyDay = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
export type LearningPace = "light" | "steady" | "intensive";

export interface StudentProfileDto {
  userId: string;
  email: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  branch: string;
  college: string;
  yearOfStudy: number;
  semester: number;
  graduationYear: number | null;
  skills: string[];
  interests: string[];
  careerGoalSlug: string | null;
  careerGoalTitle: string | null;
  onboardingStep: string;
  updatedAt: string;
}

export interface StudentPreferencesDto {
  userId: string;
  theme: string;
  learningPace: LearningPace;
  emailNotifications: boolean;
  mentorHistoryEnabled: boolean;
  remindersEnabled: boolean;
  preferredStudyTime: string;
  dailyStudyMinutes: number;
  weeklyGoalHours: number;
  preferredStudyDays: StudyDay[];
  updatedAt: string;
}

export interface AccountInfoDto {
  email: string;
  name: string;
  emailVerified: boolean;
  image: string | null;
}

export async function compressAvatarDataUrl(file: File): Promise<string> {
  const imageBitmap = await createImageBitmap(file);
  const maxSize = 256;
  const scale = Math.min(
    1,
    maxSize / Math.max(imageBitmap.width, imageBitmap.height),
  );
  const width = Math.max(64, Math.round(imageBitmap.width * scale));
  const height = Math.max(64, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize image canvas.");
  }
  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  const dataUrl = canvas.toDataURL("image/webp", 0.85);
  if (dataUrl.length > 220_000) {
    return canvas.toDataURL("image/jpeg", 0.78);
  }
  return dataUrl;
}

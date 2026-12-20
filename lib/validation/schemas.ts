import { z } from "zod";
import { isEligibleStudentAge } from "./age";

export const profileUpsertSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD")
    .refine(
      (dob) => isEligibleStudentAge(dob),
      "You must be at least 16 years old to use CampusGrow.",
    ),
  branch: z.string().trim().min(2).max(100),
  college: z.string().trim().min(2).max(160),
  yearOfStudy: z.number().int().min(1).max(6),
  semester: z.number().int().min(1).max(12),
  graduationYear: z.number().int().min(2020).max(2036).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  interests: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  careerGoalSlug: z.string().trim().min(1).max(120).nullable().optional(),
});

export const profileImageSchema = z.object({
  image: z
    .string()
    .max(250_000, "Profile picture is too large (max ~180KB).")
    .refine(
      (val) =>
        val.startsWith("https://") ||
        /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      "Profile picture must be an HTTPS URL or PNG/JPEG/WebP image.",
    )
    .nullable(),
});

export const preferencesUpdateSchema = z.object({
  theme: z.literal("light").optional(),
  learningPace: z.enum(["light", "steady", "intensive"]).optional(),
  emailNotifications: z.boolean().optional(),
  mentorHistoryEnabled: z.boolean().optional(),
  remindersEnabled: z.boolean().optional(),
  preferredStudyTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Study time must be HH:MM (24-hour)")
    .optional(),
  dailyStudyMinutes: z.number().int().min(10).max(360).optional(),
  weeklyGoalHours: z.number().int().min(1).max(60).optional(),
  preferredStudyDays: z
    .array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]))
    .min(1)
    .max(7)
    .optional(),
});

export const roleDiscoveryInputSchema = z.object({
  interests: z.array(z.string().trim().min(1)).min(1).max(10),
  goals: z.array(z.string().trim().min(1)).min(1).max(10),
  preferredActivities: z.array(z.string().trim().min(1)).min(1).max(10),
  workStyle: z.enum(["builder", "systems", "analytical", "security", "research"]),
  consentToRetain: z.boolean(),
});

export const roleSelectSchema = z.object({
  roleSlug: z.string().trim().min(1),
  selectionSource: z.enum(["direct", "discovery"]),
});

export const lessonProgressSchema = z.object({
  lessonId: z.string().uuid(),
  status: z.enum(["not_started", "in_progress", "completed"]),
  lastSectionIndex: z.number().int().min(0).max(50).default(0),
  durationMinutes: z.number().int().min(0).max(240).default(0),
});

export const lessonQuizSubmitSchema = z.object({
  lessonId: z.string().uuid(),
  answers: z.record(z.string(), z.string().min(1)),
});

export const assessmentSubmitSchema = z.object({
  assessmentId: z.string().uuid(),
  answers: z.record(z.string().uuid(), z.string().min(1)),
});

export const mentorChatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  mode: z.enum(["career_guide", "code_helper", "quiz_me", "voice"]).default("career_guide"),
  contextType: z.enum(["general", "lesson", "project", "role"]).default("general"),
  contextId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(12000),
  providerSlug: z.string().trim().min(1).max(40).optional(),
  modelId: z.string().trim().min(1).max(120).optional(),
  attachmentIds: z.array(z.string().uuid()).max(6).default([]),
  regenerate: z.boolean().optional(),
  editMessageId: z.string().uuid().optional(),
});

export const mentorRenameSchema = z.object({
  conversationId: z.string().uuid(),
  title: z.string().trim().min(1).max(160).optional(),
  selectedProvider: z.string().trim().min(1).max(40).optional(),
  selectedModel: z.string().trim().min(1).max(120).optional(),
});

export const mentorFeedbackSchema = z.object({
  messageId: z.string().uuid(),
  feedback: z.enum(["up", "down"]).nullable(),
});

export const mentorPreferencesSchema = z.object({
  defaultProvider: z.string().trim().min(1).max(40).nullable().optional(),
  defaultModel: z.string().trim().min(1).max(120).nullable().optional(),
  responseStyle: z.enum(["concise", "balanced", "detailed"]).optional(),
  personalizedLearning: z.boolean().optional(),
  voiceName: z.enum(["Kore", "Puck", "Aoede"]).optional(),
  voiceLanguage: z.enum(["en", "hi", "te", "ur"]).optional(),
  autoDetectLanguage: z.boolean().optional(),
  speakingSpeed: z.enum(["0.8x", "1.0x", "1.2x", "1.5x"]).optional(),
  conciseVoice: z.boolean().optional(),
  autoTranscription: z.boolean().optional(),
  mentorHistoryEnabled: z.boolean().optional(),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  templateSlug: z.string().trim().min(1).max(80).optional(),
  runtime: z.enum(["node22", "python312"]).default("node22"),
});

export const projectUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  runtime: z.enum(["node22", "python312"]).optional(),
  archived: z.boolean().optional(),
});

export const projectFileUpsertSchema = z.object({
  path: z.string().trim().min(1).max(240),
  content: z.string().max(262_144),
});

export const projectFileRenameSchema = z.object({
  fromPath: z.string().trim().min(1).max(240),
  toPath: z.string().trim().min(1).max(240),
});

export const projectGenerateSchema = z.object({
  prompt: z.string().trim().min(5).max(4000),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const generationJobActionSchema = z.object({
  jobId: z.string().uuid(),
  action: z.enum(["cancel", "retry"]),
});

export const notificationsPatchSchema = z.object({
  notificationId: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export const accountDeleteSchema = z.object({
  confirmEmail: z.string().trim().email(),
  confirmPhrase: z.literal("DELETE", {
    message: 'Type "DELETE" to confirm permanent account deletion.',
  }),
});

export const executionRunSchema = z.object({
  projectId: z.string().uuid().optional(),
  kind: z.enum(["practice", "install", "build", "test", "run"]).default("practice"),
  runtime: z.enum(["node22", "python312"]),
  code: z.string().min(1).max(20000).optional(),
});

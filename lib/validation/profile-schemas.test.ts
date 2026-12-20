import { describe, expect, it } from "vitest";
import {
  accountDeleteSchema,
  preferencesUpdateSchema,
  profileUpsertSchema,
} from "@/lib/validation/schemas";

describe("profile and account validation schemas", () => {
  it("validates complete academic profile payloads including optional grad year, skills, interests, and career goal", () => {
    const result = profileUpsertSchema.safeParse({
      fullName: "Aarav Sharma",
      dateOfBirth: "2004-06-15",
      branch: "Computer Science",
      college: "IIT Hyderabad",
      yearOfStudy: 3,
      semester: 5,
      graduationYear: 2027,
      skills: ["TypeScript", "React", "PostgreSQL"],
      interests: ["Distributed Systems", "AI Engineering"],
      careerGoalSlug: "full-stack-developer",
    });

    expect(result.success).toBe(true);
  });

  it("preserves backwards compatibility when optional academic fields are omitted during onboarding", () => {
    const result = profileUpsertSchema.safeParse({
      fullName: "Aarav Sharma",
      dateOfBirth: "2004-06-15",
      branch: "Computer Science",
      college: "IIT Hyderabad",
      yearOfStudy: 2,
      semester: 4,
    });

    expect(result.success).toBe(true);
  });

  it("validates study reminders and pace preferences", () => {
    const valid = preferencesUpdateSchema.safeParse({
      learningPace: "intensive",
      remindersEnabled: true,
      preferredStudyTime: "20:30",
      dailyStudyMinutes: 60,
      weeklyGoalHours: 10,
      preferredStudyDays: ["Mon", "Wed", "Fri", "Sun"],
    });
    expect(valid.success).toBe(true);

    const invalidTime = preferencesUpdateSchema.safeParse({
      preferredStudyTime: "25:99",
    });
    expect(invalidTime.success).toBe(false);
  });

  it("requires explicit DELETE phrase and email confirmation for account deletion", () => {
    const valid = accountDeleteSchema.safeParse({
      confirmEmail: "student@example.com",
      confirmPhrase: "DELETE",
    });
    expect(valid.success).toBe(true);

    const missingPhrase = accountDeleteSchema.safeParse({
      confirmEmail: "student@example.com",
      confirmPhrase: "delete",
    });
    expect(missingPhrase.success).toBe(false);
  });
});

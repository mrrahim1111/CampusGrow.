import { AppError } from "@/lib/errors";
import {
  roleDiscoveryInputSchema,
  roleSelectSchema,
} from "@/lib/validation/schemas";
import {
  createPersonalizedRoadmap,
  findRoleBySlug,
  getActiveRoadmapForUser,
  listActiveRolesWithSkills,
  saveDiscoverySession,
  switchUserActiveRole,
} from "@/server/db/repositories/career-repository";
import { updateOnboardingStep } from "@/server/db/repositories/profile-repository";
import type { RoleSuggestionItem } from "@/server/db/schema";
import { getDb } from "@/server/db";
import { learningActivity } from "@/server/db/schema";
import { createNotification } from "./notification-service";

const WORKSTYLE_ROLE_WEIGHTS: Record<string, Record<string, number>> = {
  builder: {
    "full-stack-engineer": 35,
    "ai-ml-engineer": 20,
    "backend-systems-engineer": 15,
  },
  systems: {
    "backend-systems-engineer": 35,
    "cloud-devops-engineer": 30,
    "full-stack-engineer": 15,
  },
  analytical: {
    "data-engineer": 35,
    "ai-ml-engineer": 30,
    "backend-systems-engineer": 15,
  },
  security: {
    "cybersecurity-engineer": 40,
    "cloud-devops-engineer": 25,
    "backend-systems-engineer": 15,
  },
  research: {
    "ai-ml-engineer": 35,
    "data-engineer": 25,
    "cybersecurity-engineer": 15,
  },
};

export function scoreRoleSuggestions(
  roles: Array<{ slug: string; title: string; family: string; summary: string }>,
  input: {
    interests: string[];
    goals: string[];
    preferredActivities: string[];
    workStyle: string;
  },
): RoleSuggestionItem[] {
  const tokens = [
    ...input.interests,
    ...input.goals,
    ...input.preferredActivities,
  ].map((t) => t.toLowerCase());

  const styleWeights = WORKSTYLE_ROLE_WEIGHTS[input.workStyle] ?? {};

  const scored = roles.map((role) => {
    let score = 40 + (styleWeights[role.slug] ?? 10);
    const reasons: string[] = [];

    if (styleWeights[role.slug]) {
      reasons.push(`Matches your "${input.workStyle}" work preference.`);
    }

    const text = `${role.title} ${role.family} ${role.summary}`.toLowerCase();
    const matchedKeywords = tokens.filter((tok) => text.includes(tok));
    if (matchedKeywords.length > 0) {
      score += Math.min(matchedKeywords.length * 10, 25);
      reasons.push(
        `Aligns with your interests: ${matchedKeywords.slice(0, 3).join(", ")}.`,
      );
    }

    if (reasons.length === 0) {
      reasons.push(`Strong foundational fit in ${role.family}.`);
    }

    return {
      roleSlug: role.slug,
      roleTitle: role.title,
      score: Math.min(score, 99),
      reasons,
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, 3);
}

export async function getRoleCatalog() {
  return listActiveRolesWithSkills();
}

export async function runRoleDiscovery(userId: string, input: unknown) {
  const parsed = roleDiscoveryInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid discovery questionnaire.",
      400,
    );
  }

  const roles = await listActiveRolesWithSkills();
  const suggestions = scoreRoleSuggestions(roles, parsed.data);

  const saved = await saveDiscoverySession({
    userId,
    interests: parsed.data.interests,
    goals: parsed.data.goals,
    discoveryAnswers: parsed.data.consentToRetain ? parsed.data : null,
    consentToRetain: parsed.data.consentToRetain,
    suggestions,
  });

  return {
    discoveryId: saved.id,
    suggestions,
  };
}

export async function selectTargetRole(userId: string, input: unknown) {
  const parsed = roleSelectSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid role selection.",
      400,
    );
  }

  const role = await findRoleBySlug(parsed.data.roleSlug);
  if (!role) {
    throw new AppError("NOT_FOUND", "Selected career role was not found.", 404);
  }

  await switchUserActiveRole({
    userId,
    roleId: role.id,
    selectionSource: parsed.data.selectionSource,
  });

  const roadmap = await createPersonalizedRoadmap({
    userId,
    roleId: role.id,
    roleTitle: role.title,
  });

  await updateOnboardingStep(userId, "completed");

  const db = getDb();
  await Promise.all([
    db.insert(learningActivity).values({
      userId,
      activityType: "roadmap_selected",
      targetType: "role",
      targetId: role.id,
      title: `Selected ${role.title} Roadmap`,
      href: "/curriculum",
      durationMinutes: 5,
    }),
    createNotification({
      userId,
      kind: "roadmap",
      title: `Roadmap ready: ${role.title}`,
      body: "Your 5-level personalized curriculum is ready in Learning Hub.",
      href: "/curriculum",
    }),
  ]);

  return {
    role: {
      id: role.id,
      slug: role.slug,
      title: role.title,
      family: role.family,
    },
    roadmapId: roadmap.id,
  };
}

export async function getStudentRoadmap(userId: string) {
  return getActiveRoadmapForUser(userId);
}

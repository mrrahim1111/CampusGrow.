import { AppError } from "@/lib/errors";
import { mentorChatSchema } from "@/lib/validation/schemas";
import { generateMentorReply } from "@/server/ai/adapter";
import {
  appendMentorMessage,
  createConversation,
  deleteOwnedConversation,
  findOwnedConversation,
  getDailyMentorUsage,
  incrementDailyMentorUsage,
  listConversationMessages,
  listUserConversations,
} from "@/server/db/repositories/mentor-repository";
import { findPreferencesByUserId } from "@/server/db/repositories/profile-repository";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";
import { getStudentRoadmap } from "./career-service";

const DAILY_MENTOR_REQUEST_QUOTA = 40;

function buildSystemInstruction(
  mode: "career_guide" | "code_helper" | "quiz_me",
  activeRoleTitle: string | null,
): string {
  const roleContext = activeRoleTitle
    ? `The student's selected target role is "${activeRoleTitle}".`
    : "The student has not finalized a target career role yet.";

  const modePrompt =
    mode === "code_helper"
      ? "Focus on clear debugging steps, clean code structure, edge cases, and testable verification commands."
      : mode === "quiz_me"
        ? "Act as an interactive engineering tutor: ask concise diagnostic questions, check understanding step-by-step, and explain why answers are right or wrong."
        : "Focus on engineering career guidance, skill progression, project ideas, and actionable next learning steps.";

  return [
    "You are CampusGrow's engineering AI Mentor.",
    roleContext,
    modePrompt,
    "Give clear, accurate explanations, encourage verification with tests, and never claim unverified execution results or guarantee job outcomes.",
  ].join(" ");
}

export async function getMentorConversations(userId: string) {
  return listUserConversations(userId);
}

export async function getMentorConversationDetail(
  userId: string,
  conversationId: string,
) {
  const conversation = await findOwnedConversation(userId, conversationId);
  if (!conversation) {
    throw new AppError("NOT_FOUND", "Conversation not found.", 404);
  }
  const messages = await listConversationMessages(userId, conversationId);
  return { conversation, messages };
}

export async function removeMentorConversation(
  userId: string,
  conversationId: string,
) {
  const deleted = await deleteOwnedConversation(userId, conversationId);
  if (!deleted) {
    throw new AppError("NOT_FOUND", "Conversation not found.", 404);
  }
  return deleted;
}

export async function sendMentorMessage(userId: string, input: unknown) {
  await enforceDistributedRateLimit(`mentor:${userId}`, 10, 60_000);

  const parsed = mentorChatSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid mentor message.",
      400,
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const usage = await getDailyMentorUsage(userId, today);
  if (usage && usage.requestCount >= DAILY_MENTOR_REQUEST_QUOTA) {
    throw new AppError(
      "RATE_LIMITED",
      "Daily AI Mentor quota reached. Please try again tomorrow.",
      429,
    );
  }

  const [prefs, roadmap] = await Promise.all([
    findPreferencesByUserId(userId),
    getStudentRoadmap(userId),
  ]);
  const persistHistory = prefs?.mentorHistoryEnabled ?? true;

  let conversationId = parsed.data.conversationId;
  let effectiveMode = parsed.data.mode;
  let history: Array<{ role: "user" | "assistant"; content: string }> = [];

  if (persistHistory) {
    if (conversationId) {
      const existing = await findOwnedConversation(userId, conversationId);
      if (!existing) {
        throw new AppError("NOT_FOUND", "Conversation not found.", 404);
      }
      effectiveMode =
        (existing.mode as "career_guide" | "code_helper" | "quiz_me") ??
        parsed.data.mode;
      const rows = await listConversationMessages(userId, conversationId);
      history = rows.slice(-10).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));
    } else {
      const created = await createConversation({
        userId,
        title: parsed.data.message.slice(0, 60),
        mode: parsed.data.mode,
        contextType: parsed.data.contextType,
        contextId: parsed.data.contextId,
      });
      conversationId = created.id;
    }

    await appendMentorMessage({
      conversationId,
      userId,
      role: "user",
      content: parsed.data.message,
      status: "completed",
    });
  }

  try {
    const reply = await generateMentorReply({
      systemInstruction: buildSystemInstruction(
        effectiveMode,
        roadmap?.roleTitle ?? null,
      ),
      messages: [...history, { role: "user", content: parsed.data.message }],
    });

    await incrementDailyMentorUsage(userId, today, reply.tokenCount);

    if (persistHistory && conversationId) {
      await appendMentorMessage({
        conversationId,
        userId,
        role: "assistant",
        content: reply.text,
        modelId: reply.modelId,
        tokenCount: reply.tokenCount,
        status: "completed",
      });
    }

    return {
      conversationId: conversationId ?? null,
      mode: effectiveMode,
      reply: reply.text,
      modelId: reply.modelId,
      persisted: persistHistory,
    };
  } catch (err) {
    if (persistHistory && conversationId) {
      await appendMentorMessage({
        conversationId,
        userId,
        role: "assistant",
        content:
          err instanceof AppError
            ? err.message
            : "AI Mentor provider failed to respond.",
        status: "failed",
      });
    }
    throw err;
  }
}

import { AppError } from "@/lib/errors";
import {
  mentorChatSchema,
  mentorFeedbackSchema,
  mentorPreferencesSchema,
  mentorRenameSchema,
} from "@/lib/validation/schemas";
import {
  AI_PROVIDER_CATALOG,
  type AiProviderSlug,
  type ProviderImageAttachment,
  type ProviderMessage,
} from "@/server/ai/providers";
import {
  listHealthyProviderCandidates,
  routeAiRequest,
  routeAiStream,
  routeAudioTranscription,
} from "@/server/ai/router";
import {
  appendMentorMessage,
  createConversation,
  deleteAllUserConversations,
  deleteLastAssistantMessagesAfterUser,
  deleteOwnedConversation,
  editUserMessageAndTrimFollowing,
  findOwnedConversation,
  getDailyMentorUsage,
  getOrCreateMentorPreferences,
  incrementDailyMentorUsage,
  listConversationMessages,
  listUserConversations,
  updateOwnedConversation,
  updateOwnedMessageFeedback,
  upsertMentorPreferences,
} from "@/server/db/repositories/mentor-repository";
import {
  findPreferencesByUserId,
  upsertPreferences,
} from "@/server/db/repositories/profile-repository";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";
import {
  assertSufficientCredits,
  deductCreditsAtomic,
  estimateCreditCost,
  getUsageAndCreditsSummary,
} from "./credit-service";
import { resolveOwnedAttachmentsForPrompt } from "./mentor-attachment-service";
import {
  formatLearningContextPrompt,
  getStudentLearningContext,
} from "./mentor-learning-context";

const DAILY_MENTOR_REQUEST_QUOTA = 60;
const RECENT_CONTEXT_WINDOW_MESSAGES = 12;

export interface MentorModelOption {
  providerSlug: AiProviderSlug;
  providerDisplayName: string;
  modelId: string;
  displayName: string;
  description: string;
  categoryTags: string[];
  contextWindow: number;
  isFreeTier: boolean;
  supportsStreaming: boolean;
  supportsVision: boolean;
  supportsFiles: boolean;
  supportsVoice: boolean;
  recommended: boolean;
}

export interface MentorStreamEvent {
  type: "meta" | "fallback" | "delta" | "done" | "error";
  conversationId?: string;
  messageId?: string;
  providerSlug?: AiProviderSlug;
  providerDisplayName?: string;
  modelId?: string;
  fallbackUsed?: boolean;
  requestedProvider?: AiProviderSlug;
  requestedModel?: string;
  fallbackReason?: string;
  delta?: string;
  fullText?: string;
  status?: "completed" | "stopped" | "failed";
  creditsCharged?: number;
  balanceAfter?: number;
  errorMessage?: string;
}

function getProviderDisplayName(slug: AiProviderSlug): string {
  return (
    AI_PROVIDER_CATALOG.find((p) => p.slug === slug)?.displayName ?? slug
  );
}

export async function getMentorModelsRegistry() {
  const configured = await listHealthyProviderCandidates("chat", true);
  const models: MentorModelOption[] = [];
  let recommendedAssigned = false;

  for (const candidate of configured) {
    const catalog = AI_PROVIDER_CATALOG.find((p) => p.slug === candidate.slug);
    const modelIds = candidate.availableModels.length
      ? candidate.availableModels
      : [candidate.defaultModelId];

    for (const modelId of modelIds) {
      const meta = catalog?.defaultModels.find((m) => m.modelId === modelId);
      const isRecommended = !recommendedAssigned && modelId === candidate.defaultModelId;
      if (isRecommended) recommendedAssigned = true;

      const tags = new Set<string>(meta?.categoryTags ?? ["fast"]);
      if (isRecommended) tags.add("recommended");

      models.push({
        providerSlug: candidate.slug,
        providerDisplayName: candidate.displayName,
        modelId,
        displayName: meta?.displayName ?? modelId,
        description:
          meta?.description ??
          `${candidate.displayName} configured model ready for general & engineering tasks.`,
        categoryTags: Array.from(tags),
        contextWindow: meta?.contextWindow ?? 32_000,
        isFreeTier: meta?.isFreeTier ?? candidate.freeTierOnly,
        supportsStreaming: meta?.supportsStreaming ?? true,
        supportsVision:
          meta?.supportsVision ??
          (candidate.slug === "gemini" ||
            candidate.slug === "openai" ||
            candidate.slug === "anthropic"),
        supportsFiles: meta?.supportsFiles ?? true,
        supportsVoice: meta?.supportsVoice ?? candidate.slug === "gemini",
        recommended: isRecommended,
      });
    }
  }

  return {
    configuredProviders: configured.map((c) => ({
      slug: c.slug,
      displayName: c.displayName,
      defaultModelId: c.defaultModelId,
    })),
    models,
  };
}

function buildMentorSystemPrompt(params: {
  mode: "career_guide" | "code_helper" | "quiz_me" | "voice";
  responseStyle: string;
  learningContextPrompt: string | null;
  conversationSummary: string | null;
  conciseVoice?: boolean;
  voiceLanguage?: string;
}): string {
  const styleInstruction =
    params.responseStyle === "concise" || (params.mode === "voice" && params.conciseVoice)
      ? "Be concise, high-signal, and under ~120 words unless the student explicitly requests deep detail."
      : params.responseStyle === "detailed"
        ? "Provide thorough explanations, edge cases, examples, and step-by-step reasoning."
        : "Balance clarity and depth: use clean structure, headings or bullet points when helpful, and runnable code examples.";

  const modeInstruction =
    params.mode === "code_helper"
      ? "Help with programming, debugging, architecture, math, and technical reviews across any language."
      : params.mode === "quiz_me"
        ? "Act as an interactive engineering tutor: probe understanding with crisp questions and evaluate reasoning step-by-step."
        : params.mode === "voice"
          ? `You are in a live voice mentorship session (${params.voiceLanguage || "en"}). Speak naturally in clear short sentences suitable for audio playback without heavy markdown tables.`
          : "Act as a general-purpose intelligent AI assistant and CampusGrow learning mentor. Answer any programming, math, academic, career, writing, or technical question directly without restricting topics.";

  const sections = [
    "You are CampusGrow AI Mentor, a versatile general-purpose AI assistant and engineering mentor.",
    modeInstruction,
    styleInstruction,
    "Format code in fenced markdown code blocks with explicit language tags, math clearly, and never fabricate file contents or unexecuted test results.",
  ];

  if (params.learningContextPrompt) {
    sections.push(params.learningContextPrompt);
  }
  if (params.conversationSummary) {
    sections.push(`Earlier conversation summary:\n${params.conversationSummary}`);
  }

  return sections.join("\n\n");
}

function summarizeOlderMessages(
  olderRows: Array<{ role: string; content: string }>,
): string {
  const snippets = olderRows
    .slice(-16)
    .map((r) => `${r.role === "user" ? "Student" : "Mentor"}: ${r.content.replace(/\s+/g, " ").slice(0, 140)}`)
    .join(" | ");
  return snippets.slice(0, 1200);
}

function normalizeMessagesForProvider(
  rows: Array<{ role: string; content: string }>,
  latestUserMessage: string,
  latestImages: ProviderImageAttachment[],
  attachmentTextContext: string,
): ProviderMessage[] {
  const historyMsgs: ProviderMessage[] = rows.map((row) => ({
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.content,
  }));

  const fullUserContent = attachmentTextContext
    ? `${latestUserMessage}\n\n${attachmentTextContext}`
    : latestUserMessage;

  historyMsgs.push({
    role: "user",
    content: fullUserContent,
    ...(latestImages.length > 0 ? { images: latestImages } : {}),
  });

  return historyMsgs;
}

export async function getMentorConversations(userId: string, query?: string) {
  return listUserConversations(userId, query);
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

export async function renameMentorConversation(userId: string, input: unknown) {
  const parsed = mentorRenameSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid conversation update.",
      400,
    );
  }
  const updated = await updateOwnedConversation(
    userId,
    parsed.data.conversationId,
    {
      title: parsed.data.title,
      selectedProvider: parsed.data.selectedProvider,
      selectedModel: parsed.data.selectedModel,
    },
  );
  if (!updated) {
    throw new AppError("NOT_FOUND", "Conversation not found.", 404);
  }
  return updated;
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

export async function clearAllMentorConversations(userId: string) {
  const count = await deleteAllUserConversations(userId);
  return { clearedCount: count };
}

export async function setMentorMessageFeedback(userId: string, input: unknown) {
  const parsed = mentorFeedbackSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid feedback payload.",
      400,
    );
  }
  const updated = await updateOwnedMessageFeedback(
    userId,
    parsed.data.messageId,
    parsed.data.feedback,
  );
  if (!updated) {
    throw new AppError("NOT_FOUND", "Message not found.", 404);
  }
  return updated;
}

export async function getMentorSettingsState(userId: string) {
  const [mentorPrefs, userPrefs, learningCtx, credits] = await Promise.all([
    getOrCreateMentorPreferences(userId),
    findPreferencesByUserId(userId),
    getStudentLearningContext(userId),
    getUsageAndCreditsSummary(userId),
  ]);

  return {
    preferences: {
      ...mentorPrefs,
      mentorHistoryEnabled: userPrefs?.mentorHistoryEnabled ?? true,
    },
    learningContext: learningCtx,
    credits: credits.account,
  };
}

export async function updateMentorSettingsState(userId: string, input: unknown) {
  const parsed = mentorPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid mentor settings.",
      400,
    );
  }

  const { mentorHistoryEnabled, ...mentorFields } = parsed.data;
  const tasks: Promise<unknown>[] = [];

  if (Object.keys(mentorFields).length > 0) {
    tasks.push(upsertMentorPreferences(userId, mentorFields));
  }
  if (mentorHistoryEnabled !== undefined) {
    tasks.push(upsertPreferences(userId, { mentorHistoryEnabled }));
  }

  await Promise.all(tasks);
  return getMentorSettingsState(userId);
}

export async function* streamMentorChat(params: {
  userId: string;
  input: unknown;
  signal?: AbortSignal;
}): AsyncGenerator<MentorStreamEvent, void, unknown> {
  const { userId, input, signal } = params;
  await enforceDistributedRateLimit(`mentor:${userId}`, 15, 60_000);

  const parsed = mentorChatSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid mentor message.",
      400,
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const [dailyUsage, userPrefs, mentorPrefs] = await Promise.all([
    getDailyMentorUsage(userId, today),
    findPreferencesByUserId(userId),
    getOrCreateMentorPreferences(userId),
  ]);

  if (dailyUsage && dailyUsage.requestCount >= DAILY_MENTOR_REQUEST_QUOTA) {
    throw new AppError(
      "RATE_LIMITED",
      "Daily AI Mentor quota reached. Please try again tomorrow.",
      429,
    );
  }

  const attachmentCost = parsed.data.attachmentIds.length > 0 ? 6 : 4;
  await assertSufficientCredits(userId, attachmentCost);

  const persistHistory = userPrefs?.mentorHistoryEnabled ?? true;
  const learningCtx = mentorPrefs.personalizedLearning
    ? await getStudentLearningContext(userId)
    : null;

  let conversationId = parsed.data.conversationId;
  let effectiveMode = parsed.data.mode;
  let conversationSummary: string | null = null;
  let historyRows: Array<{ role: string; content: string }> = [];
  let requestedProvider = parsed.data.providerSlug as AiProviderSlug | undefined;
  let requestedModel = parsed.data.modelId;

  if (!requestedProvider && mentorPrefs.defaultProvider) {
    requestedProvider = mentorPrefs.defaultProvider as AiProviderSlug;
    requestedModel = requestedModel ?? mentorPrefs.defaultModel ?? undefined;
  }

  if (persistHistory) {
    if (conversationId) {
      const existing = await findOwnedConversation(userId, conversationId);
      if (!existing) {
        throw new AppError("NOT_FOUND", "Conversation not found.", 404);
      }
      effectiveMode =
        (existing.mode as "career_guide" | "code_helper" | "quiz_me" | "voice") ??
        parsed.data.mode;
      conversationSummary = existing.summaryText ?? null;

      if (!requestedProvider && existing.selectedProvider) {
        requestedProvider = existing.selectedProvider as AiProviderSlug;
        requestedModel = requestedModel ?? existing.selectedModel ?? undefined;
      }

      if (parsed.data.editMessageId) {
        const edited = await editUserMessageAndTrimFollowing({
          userId,
          conversationId,
          messageId: parsed.data.editMessageId,
          newContent: parsed.data.message,
        });
        if (!edited) {
          throw new AppError("NOT_FOUND", "Editable message not found.", 404);
        }
        const rows = await listConversationMessages(userId, conversationId);
        historyRows = rows.slice(0, -1).map((m) => ({
          role: m.role,
          content: m.content,
        }));
      } else if (parsed.data.regenerate) {
        const lastUserMsg = await deleteLastAssistantMessagesAfterUser({
          userId,
          conversationId,
        });
        if (!lastUserMsg) {
          throw new AppError(
            "BAD_REQUEST",
            "No previous prompt to regenerate.",
            400,
          );
        }
        const rows = await listConversationMessages(userId, conversationId);
        historyRows = rows.slice(0, -1).map((m) => ({
          role: m.role,
          content: m.content,
        }));
      } else {
        const rows = await listConversationMessages(userId, conversationId);
        historyRows = rows.map((m) => ({
          role: m.role,
          content: m.content,
        }));
      }

      if (requestedProvider || requestedModel) {
        await updateOwnedConversation(userId, conversationId, {
          selectedProvider: requestedProvider ?? null,
          selectedModel: requestedModel ?? null,
        });
      }
    } else {
      const created = await createConversation({
        userId,
        title: parsed.data.message.slice(0, 64),
        mode: effectiveMode,
        contextType: parsed.data.contextType,
        contextId: parsed.data.contextId,
        selectedProvider: requestedProvider,
        selectedModel: requestedModel,
      });
      conversationId = created.id;
    }
  }

  const resolvedAttachments = await resolveOwnedAttachmentsForPrompt(
    userId,
    parsed.data.attachmentIds,
    conversationId,
  );

  let userMessageId: string | undefined;
  if (
    persistHistory &&
    conversationId &&
    !parsed.data.regenerate &&
    !parsed.data.editMessageId
  ) {
    const savedUser = await appendMentorMessage({
      conversationId,
      userId,
      role: "user",
      content: parsed.data.message,
      attachmentsJson: resolvedAttachments.refs,
      status: "completed",
    });
    userMessageId = savedUser.id;
  }

  if (historyRows.length > RECENT_CONTEXT_WINDOW_MESSAGES) {
    const older = historyRows.slice(
      0,
      historyRows.length - RECENT_CONTEXT_WINDOW_MESSAGES,
    );
    const recent = historyRows.slice(-RECENT_CONTEXT_WINDOW_MESSAGES);
    const nextSummary = summarizeOlderMessages(older);
    conversationSummary = conversationSummary
      ? `${conversationSummary}\n${nextSummary}`.slice(-1500)
      : nextSummary;
    historyRows = recent;
    if (persistHistory && conversationId) {
      await updateOwnedConversation(userId, conversationId, {
        summaryText: conversationSummary,
      });
    }
  }

  const systemInstruction = buildMentorSystemPrompt({
    mode: effectiveMode,
    responseStyle: mentorPrefs.responseStyle,
    learningContextPrompt: learningCtx
      ? formatLearningContextPrompt(learningCtx)
      : null,
    conversationSummary,
    conciseVoice: mentorPrefs.conciseVoice,
    voiceLanguage: mentorPrefs.voiceLanguage,
  });

  const providerMessages = normalizeMessagesForProvider(
    historyRows,
    parsed.data.message,
    resolvedAttachments.images,
    resolvedAttachments.textContext,
  );

  let activeProvider: AiProviderSlug | undefined = requestedProvider;
  let activeModel: string | undefined = requestedModel;
  let fallbackNotified = false;
  let fullText = "";

  yield {
    type: "meta",
    conversationId,
    messageId: userMessageId,
    providerSlug: activeProvider,
    providerDisplayName: activeProvider
      ? getProviderDisplayName(activeProvider)
      : undefined,
    modelId: activeModel,
  };

  try {
    for await (const chunk of routeAiStream(
      {
        systemInstruction,
        messages: providerMessages,
        temperature: 0.35,
        maxTokens: 2048,
        modelId: requestedModel,
      },
      {
        taskType: effectiveMode === "code_helper" ? "coding" : "chat",
        preferredProvider: requestedProvider,
        preferredModel: requestedModel,
        userId,
        freeFirst: true,
        requireVision: resolvedAttachments.images.length > 0,
        signal,
      },
    )) {
      activeProvider = chunk.providerSlug;
      activeModel = chunk.modelId;

      if (chunk.fallbackUsed && !fallbackNotified) {
        fallbackNotified = true;
        yield {
          type: "fallback",
          providerSlug: chunk.providerSlug,
          providerDisplayName: getProviderDisplayName(chunk.providerSlug),
          modelId: chunk.modelId,
          fallbackUsed: true,
          requestedProvider: chunk.requestedProvider,
          requestedModel: chunk.requestedModel,
          fallbackReason: chunk.fallbackReason,
        };
      }

      fullText += chunk.delta;
      yield {
        type: "delta",
        providerSlug: chunk.providerSlug,
        modelId: chunk.modelId,
        delta: chunk.delta,
      };
    }

    const wasStopped = Boolean(signal?.aborted);
    const status: "completed" | "stopped" = wasStopped ? "stopped" : "completed";
    const approxTokens = Math.max(
      1,
      Math.ceil((parsed.data.message.length + fullText.length) / 4),
    );

    await incrementDailyMentorUsage(userId, today, approxTokens);

    let balanceAfter: number | undefined;
    let creditsCharged = 0;
    if (fullText.trim().length > 0) {
      const feature = resolvedAttachments.refs.length > 0 ? "attachment" : "text";
      const inTok = Math.ceil(parsed.data.message.length / 4);
      const outTok = Math.ceil(fullText.length / 4);
      const deduction = await deductCreditsAtomic({
        userId,
        feature,
        providerSlug: activeProvider ?? "gemini",
        modelId: activeModel ?? "auto",
        inputTokens: inTok,
        outputTokens: outTok,
        description:
          resolvedAttachments.refs.length > 0
            ? "Attachment Q&A Session"
            : "AI Mentor Text Chat",
      });
      balanceAfter = deduction.balance;
      creditsCharged = estimateCreditCost({
        feature,
        inputTokens: inTok,
        outputTokens: outTok,
      });
    }

    let assistantMsgId: string | undefined;
    if (persistHistory && conversationId && fullText.trim().length > 0) {
      const savedAssistant = await appendMentorMessage({
        conversationId,
        userId,
        role: "assistant",
        content: fullText,
        providerSlug: activeProvider,
        modelId: activeModel,
        tokenCount: approxTokens,
        status,
      });
      assistantMsgId = savedAssistant.id;
    }

    yield {
      type: "done",
      conversationId,
      messageId: assistantMsgId,
      providerSlug: activeProvider,
      providerDisplayName: activeProvider
        ? getProviderDisplayName(activeProvider)
        : undefined,
      modelId: activeModel,
      fullText,
      status,
      creditsCharged,
      balanceAfter,
    };
  } catch (err) {
    const errorMessage =
      err instanceof AppError
        ? err.message
        : "AI Mentor encountered an error generating this response.";

    if (persistHistory && conversationId && fullText.trim().length > 0) {
      await appendMentorMessage({
        conversationId,
        userId,
        role: "assistant",
        content: fullText,
        providerSlug: activeProvider,
        modelId: activeModel,
        status: "stopped",
      });
    } else if (persistHistory && conversationId) {
      await appendMentorMessage({
        conversationId,
        userId,
        role: "assistant",
        content: errorMessage,
        providerSlug: activeProvider,
        modelId: activeModel,
        status: "failed",
      });
    }

    yield {
      type: "error",
      conversationId,
      errorMessage,
    };
  }
}

export async function sendMentorMessage(userId: string, input: unknown) {
  let finalEvent: MentorStreamEvent | null = null;
  let accumulated = "";

  for await (const ev of streamMentorChat({ userId, input })) {
    if (ev.type === "delta" && ev.delta) {
      accumulated += ev.delta;
    } else if (ev.type === "done") {
      finalEvent = ev;
    } else if (ev.type === "error") {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        ev.errorMessage ?? "AI Mentor failed to respond.",
        503,
      );
    }
  }

  return {
    conversationId: finalEvent?.conversationId ?? null,
    messageId: finalEvent?.messageId ?? null,
    reply: finalEvent?.fullText ?? accumulated,
    providerSlug: finalEvent?.providerSlug ?? null,
    modelId: finalEvent?.modelId ?? null,
    creditsCharged: finalEvent?.creditsCharged ?? 0,
    balanceAfter: finalEvent?.balanceAfter ?? null,
  };
}

export async function handleVoiceTurn(params: {
  userId: string;
  audioBuffer?: Buffer;
  mimeType?: string;
  transcriptText?: string;
  conversationId?: string;
  language?: string;
  providerSlug?: AiProviderSlug;
  modelId?: string;
}) {
  await enforceDistributedRateLimit(`mentor:voice:${params.userId}`, 15, 60_000);
  await assertSufficientCredits(params.userId, 8);

  const [mentorPrefs, userPrefs, learningCtx] = await Promise.all([
    getOrCreateMentorPreferences(params.userId),
    findPreferencesByUserId(params.userId),
    getStudentLearningContext(params.userId),
  ]);

  let transcript = params.transcriptText?.trim() ?? "";
  let sttProvider = "browser-speech";

  if (!transcript && params.audioBuffer && params.audioBuffer.length > 0) {
    const stt = await routeAudioTranscription({
      audioBuffer: params.audioBuffer,
      mimeType: params.mimeType || "audio/webm",
      language: params.language ?? mentorPrefs.voiceLanguage,
    });
    transcript = stt.transcript;
    sttProvider = stt.providerSlug;
  }

  if (!transcript) {
    throw new AppError(
      "BAD_REQUEST",
      "Could not detect speech. Please speak clearly and try again.",
      400,
    );
  }

  const persistHistory = userPrefs?.mentorHistoryEnabled ?? true;
  let conversationId = params.conversationId;
  let history: Array<{ role: "user" | "assistant"; content: string }> = [];

  if (persistHistory) {
    if (conversationId) {
      const existing = await findOwnedConversation(
        params.userId,
        conversationId,
      );
      if (!existing) {
        throw new AppError("NOT_FOUND", "Voice conversation not found.", 404);
      }
      const rows = await listConversationMessages(
        params.userId,
        conversationId,
      );
      history = rows.slice(-10).map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      }));
    } else {
      const created = await createConversation({
        userId: params.userId,
        title: `Voice: ${transcript.slice(0, 48)}`,
        mode: "voice",
        contextType: "general",
        selectedProvider:
          params.providerSlug ?? (mentorPrefs.defaultProvider as AiProviderSlug | undefined),
        selectedModel: params.modelId ?? mentorPrefs.defaultModel ?? undefined,
      });
      conversationId = created.id;
    }

    await appendMentorMessage({
      conversationId,
      userId: params.userId,
      role: "user",
      content: transcript,
      status: "completed",
    });
  }

  const systemInstruction = buildMentorSystemPrompt({
    mode: "voice",
    responseStyle: mentorPrefs.conciseVoice ? "concise" : mentorPrefs.responseStyle,
    learningContextPrompt: mentorPrefs.personalizedLearning
      ? formatLearningContextPrompt(learningCtx)
      : null,
    conversationSummary: null,
    conciseVoice: mentorPrefs.conciseVoice,
    voiceLanguage: params.language ?? mentorPrefs.voiceLanguage,
  });

  const aiReply = await routeAiRequest(
    {
      systemInstruction,
      messages: [...history, { role: "user", content: transcript }],
      temperature: 0.4,
      maxTokens: mentorPrefs.conciseVoice ? 400 : 900,
      modelId: params.modelId ?? mentorPrefs.defaultModel ?? undefined,
    },
    {
      taskType: "chat",
      preferredProvider:
        params.providerSlug ??
        (mentorPrefs.defaultProvider as AiProviderSlug | undefined),
      preferredModel: params.modelId ?? mentorPrefs.defaultModel ?? undefined,
      userId: params.userId,
      freeFirst: true,
    },
  );

  const today = new Date().toISOString().slice(0, 10);
  await incrementDailyMentorUsage(params.userId, today, aiReply.tokenCount);

  const deduction = await deductCreditsAtomic({
    userId: params.userId,
    feature: "voice",
    providerSlug: aiReply.providerSlug,
    modelId: aiReply.modelId,
    inputTokens: aiReply.inputTokens,
    outputTokens: aiReply.outputTokens,
    description: "Voice Chat Session",
  });

  if (persistHistory && conversationId) {
    await appendMentorMessage({
      conversationId,
      userId: params.userId,
      role: "assistant",
      content: aiReply.text,
      providerSlug: aiReply.providerSlug,
      modelId: aiReply.modelId,
      tokenCount: aiReply.tokenCount,
      status: "completed",
    });
  }

  return {
    conversationId: conversationId ?? null,
    transcript,
    reply: aiReply.text,
    sttProvider,
    providerSlug: aiReply.providerSlug,
    modelId: aiReply.modelId,
    creditsCharged: estimateCreditCost({
      feature: "voice",
      inputTokens: aiReply.inputTokens,
      outputTokens: aiReply.outputTokens,
    }),
    balanceAfter: deduction.balance,
  };
}

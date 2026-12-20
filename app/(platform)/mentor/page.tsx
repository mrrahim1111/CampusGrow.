"use client";

import {
  ArrowUp,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileText,
  History,
  Menu,
  Paperclip,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AttachmentSheet } from "@/components/mentor/attachment-sheet";
import { ConversationHistorySheet } from "@/components/mentor/conversation-history-sheet";
import { MentorMarkdownRenderer } from "@/components/mentor/markdown-renderer";
import { MentorSettingsSheet } from "@/components/mentor/mentor-settings-sheet";
import { ModelSelectorSheet } from "@/components/mentor/model-selector-sheet";
import type {
  MentorAttachmentRef,
  MentorChatMessage,
  MentorConversationSummary,
  MentorModelOption,
  MentorPreferencesData,
  StudentLearningContextView,
  UsageAndCreditsData,
} from "@/components/mentor/types";
import { UsageCreditsSheet } from "@/components/mentor/usage-credits-sheet";
import { VoiceChatOverlay } from "@/components/mentor/voice-chat-overlay";
import { VoiceSettingsSheet } from "@/components/mentor/voice-settings-sheet";

type MentorMode = "career_guide" | "code_helper" | "quiz_me";

const SUGGESTION_PILLS = [
  "What should I build next for my career roadmap?",
  "Debug a Python async function with clean tests",
  "Explain dynamic programming with a step-by-step table",
  "Compare REST, GraphQL, and gRPC for mobile backends",
  "Quiz me on SQL transactions & database indexing",
];

const DEFAULT_PREFS: MentorPreferencesData = {
  defaultProvider: null,
  defaultModel: null,
  responseStyle: "balanced",
  personalizedLearning: true,
  voiceName: "Kore",
  voiceLanguage: "en",
  autoDetectLanguage: true,
  speakingSpeed: "1.0x",
  conciseVoice: false,
  autoTranscription: true,
  mentorHistoryEnabled: true,
};

export default function MentorPage() {
  const [models, setModels] = useState<MentorModelOption[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<MentorConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MentorChatMessage[]>([]);
  const [mode, setMode] = useState<MentorMode>("career_guide");

  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<MentorAttachmentRef[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);

  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [streamingModelLabel, setStreamingModelLabel] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<{
    activeLabel: string;
    requestedProvider?: string;
    requestedModel?: string;
    reason?: string;
  } | null>(null);

  const [preferences, setPreferences] = useState<MentorPreferencesData>(DEFAULT_PREFS);
  const [learningContext, setLearningContext] =
    useState<StudentLearningContextView | null>(null);
  const [usageSummary, setUsageSummary] = useState<UsageAndCreditsData | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Stitch Sheets & Overlays
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [historySheetOpen, setHistorySheetOpen] = useState(false);
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(false);
  const [settingsSheetOpen, setSettingsSheetOpen] = useState(false);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const [usageSheetOpen, setUsageSheetOpen] = useState(false);
  const [voiceOverlayOpen, setVoiceOverlayOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomScrollRef = useRef<HTMLDivElement>(null);

  const activeModelOption = useMemo(() => {
    if (models.length === 0) return null;
    if (selectedProvider && selectedModelId) {
      const exact = models.find(
        (m) =>
          m.providerSlug === selectedProvider && m.modelId === selectedModelId,
      );
      if (exact) return exact;
    }
    return models.find((m) => m.recommended) ?? models[0]!;
  }, [models, selectedProvider, selectedModelId]);

  const loadUsage = useCallback(async () => {
    setUsageLoading(true);
    try {
      const res = await fetch("/api/mentor/usage");
      if (res.ok) {
        const json = (await res.json()) as UsageAndCreditsData;
        setUsageSummary(json);
      }
    } finally {
      setUsageLoading(false);
    }
  }, []);

  const loadConversations = useCallback(async (q?: string) => {
    setHistoryLoading(true);
    try {
      const qs = q ? `?q=${encodeURIComponent(q)}` : "";
      const res = await fetch(`/api/mentor${qs}`);
      if (res.ok) {
        const json = (await res.json()) as {
          conversations?: MentorConversationSummary[];
        };
        setConversations(json.conversations ?? []);
      }
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadConversationDetail = useCallback(async (conversationId: string) => {
    setErrorBanner(null);
    const res = await fetch(
      `/api/mentor?conversationId=${encodeURIComponent(conversationId)}`,
    );
    if (!res.ok) return;
    const json = (await res.json()) as {
      conversation: MentorConversationSummary;
      messages: MentorChatMessage[];
    };
    setActiveConversationId(json.conversation.id);
    setMessages(json.messages ?? []);
    if (json.conversation.selectedProvider) {
      setSelectedProvider(json.conversation.selectedProvider);
    }
    if (json.conversation.selectedModel) {
      setSelectedModelId(json.conversation.selectedModel);
    }
  }, []);

  // Initial bootstrap: Models + Settings + Conversations + Usage + Deep links
  useEffect(() => {
    let active = true;
    async function init() {
      const [modelsRes, settingsRes, convRes, usageRes] = await Promise.all([
        fetch("/api/mentor/models"),
        fetch("/api/mentor/settings"),
        fetch("/api/mentor"),
        fetch("/api/mentor/usage"),
      ]);

      if (!active) return;

      let loadedModels: MentorModelOption[] = [];
      if (modelsRes.ok) {
        const mj = (await modelsRes.json()) as { models?: MentorModelOption[] };
        loadedModels = mj.models ?? [];
        setModels(loadedModels);
      }

      if (settingsRes.ok) {
        const sj = (await settingsRes.json()) as {
          preferences?: MentorPreferencesData;
          learningContext?: StudentLearningContextView;
        };
        if (sj.preferences) {
          setPreferences(sj.preferences);
          if (sj.preferences.defaultProvider && sj.preferences.defaultModel) {
            setSelectedProvider(sj.preferences.defaultProvider);
            setSelectedModelId(sj.preferences.defaultModel);
          } else if (loadedModels.length > 0) {
            const rec =
              loadedModels.find((m) => m.recommended) ?? loadedModels[0]!;
            setSelectedProvider(rec.providerSlug);
            setSelectedModelId(rec.modelId);
          }
        }
        if (sj.learningContext) {
          setLearningContext(sj.learningContext);
        }
      }

      if (convRes.ok) {
        const cj = (await convRes.json()) as {
          conversations?: MentorConversationSummary[];
        };
        setConversations(cj.conversations ?? []);
      }

      if (usageRes.ok) {
        const uj = (await usageRes.json()) as UsageAndCreditsData;
        setUsageSummary(uj);
      }

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const topic = params.get("topic");
        const qMode = params.get("mode") as MentorMode | null;
        if (qMode && ["career_guide", "code_helper", "quiz_me"].includes(qMode)) {
          setMode(qMode);
        }
        if (topic) setInput(topic);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, streamingText]);

  const handleUpdatePreferences = async (
    patch: Partial<MentorPreferencesData>,
  ) => {
    const prev = preferences;
    setPreferences({ ...prev, ...patch });
    const res = await fetch("/api/mentor/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const sj = (await res.json()) as { preferences: MentorPreferencesData };
      setPreferences(sj.preferences);
    } else {
      setPreferences(prev);
    }
  };

  const handleSelectModel = async (model: MentorModelOption) => {
    setSelectedProvider(model.providerSlug);
    setSelectedModelId(model.modelId);
    setFallbackNotice(null);

    if (activeConversationId) {
      await fetch("/api/mentor", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversationId,
          selectedProvider: model.providerSlug,
          selectedModel: model.modelId,
        }),
      });
    } else {
      await handleUpdatePreferences({
        defaultProvider: model.providerSlug,
        defaultModel: model.modelId,
      });
    }
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setActiveConversationId(null);
    setMessages([]);
    setAttachments([]);
    setEditingMessageId(null);
    setStreaming(false);
    setStreamingText("");
    setErrorBanner(null);
    setFallbackNotice(null);
  };

  const executeStreamSend = async (params: {
    text: string;
    regenerate?: boolean;
    editMessageId?: string;
    overrideProvider?: string;
    overrideModel?: string;
  }) => {
    const promptText = params.text.trim();
    if (!promptText || streaming) return;

    setErrorBanner(null);
    setFallbackNotice(null);

    const providerToUse = overrideOr(params.overrideProvider, selectedProvider);
    const modelToUse = overrideOr(params.overrideModel, selectedModelId);
    const attSnapshot = [...attachments];

    if (!params.regenerate && !params.editMessageId) {
      setMessages((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          role: "user",
          content: promptText,
          attachmentsJson: attSnapshot,
          createdAt: new Date().toISOString(),
        },
      ]);
      setInput("");
      setAttachments([]);
    } else if (params.editMessageId) {
      const idx = messages.findIndex((m) => m.id === params.editMessageId);
      if (idx >= 0) {
        setMessages((prev) => [
          ...prev.slice(0, idx),
          { ...prev[idx]!, content: promptText },
        ]);
      }
      setEditingMessageId(null);
      setInput("");
    } else if (params.regenerate) {
      const revIdx = [...messages].reverse().findIndex((m) => m.role === "user");
      if (revIdx >= 0) {
        const userIdx = messages.length - 1 - revIdx;
        setMessages((prev) => prev.slice(0, userIdx + 1));
      }
    }

    setStreaming(true);
    setStreamingText("");
    setStreamingModelLabel(activeModelOption?.displayName ?? "AI Mentor");

    const controller = new AbortController();
    abortRef.current = controller;
    let resolvedConvId = activeConversationId;

    try {
      const res = await fetch("/api/mentor?stream=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: activeConversationId ?? undefined,
          mode,
          message: promptText,
          providerSlug: providerToUse ?? undefined,
          modelId: modelToUse ?? undefined,
          attachmentIds: attSnapshot.map((a) => a.id),
          regenerate: params.regenerate,
          editMessageId: params.editMessageId,
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        throw new Error(
          errJson.error?.message ?? "AI Mentor request could not be completed.",
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let localAccumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const chunk of events) {
          const line = chunk
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;
          const ev = JSON.parse(line.slice(6)) as {
            type: string;
            conversationId?: string;
            messageId?: string;
            providerSlug?: string;
            providerDisplayName?: string;
            modelId?: string;
            requestedProvider?: string;
            requestedModel?: string;
            fallbackReason?: string;
            delta?: string;
            fullText?: string;
            status?: string;
            errorMessage?: string;
          };

          if (ev.type === "meta" && ev.conversationId) {
            resolvedConvId = ev.conversationId;
            setActiveConversationId(ev.conversationId);
          } else if (ev.type === "fallback") {
            setFallbackNotice({
              activeLabel: `${ev.providerDisplayName ?? ev.providerSlug ?? "Backup"} (${ev.modelId ?? "auto"})`,
              requestedProvider: ev.requestedProvider,
              requestedModel: ev.requestedModel,
              reason: ev.fallbackReason,
            });
            setStreamingModelLabel(
              ev.providerDisplayName ?? ev.modelId ?? "Backup Model",
            );
          } else if (ev.type === "delta" && ev.delta) {
            localAccumulated += ev.delta;
            setStreamingText(localAccumulated);
          } else if (ev.type === "error") {
            throw new Error(ev.errorMessage ?? "AI provider failed.");
          } else if (ev.type === "done") {
            if (ev.conversationId) resolvedConvId = ev.conversationId;
            const finalContent = ev.fullText ?? localAccumulated;
            setMessages((prev) => [
              ...prev,
              {
                id: ev.messageId ?? `ai-${Date.now()}`,
                role: "assistant",
                content: finalContent,
                providerSlug: ev.providerSlug,
                modelId: ev.modelId,
                status: ev.status ?? "completed",
                createdAt: new Date().toISOString(),
              },
            ]);
          }
        }
      }

      if (resolvedConvId && preferences.mentorHistoryEnabled) {
        await loadConversationDetail(resolvedConvId);
      }
      await Promise.all([loadConversations(), loadUsage()]);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setErrorBanner(
          err instanceof Error ? err.message : "Failed to generate response.",
        );
        if (!params.regenerate && !params.editMessageId) {
          setInput(promptText);
          setAttachments(attSnapshot);
        }
      }
    } finally {
      setStreaming(false);
      setStreamingText("");
      abortRef.current = null;
    }
  };

  const handleFeedback = async (
    messageId: string,
    target: "up" | "down",
  ) => {
    const existing = messages.find((m) => m.id === messageId);
    const nextVal = existing?.feedback === target ? null : target;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: nextVal } : m)),
    );
    await fetch("/api/mentor", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "feedback",
        messageId,
        feedback: nextVal,
      }),
    });
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const latestConversation = conversations[0] ?? null;

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      {/* Stitch Sticky Mentor Header */}
      <header className="sticky top-0 z-30 -mx-4 mb-3 flex items-center justify-between border-b border-[#DCE5E2]/80 bg-[#F6FAF8]/95 px-4 py-2.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            void loadConversations();
            setHistorySheetOpen(true);
          }}
          aria-label="Open conversation history"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-xs transition hover:border-[#00A878]"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setModelSheetOpen(true)}
          className="flex max-w-[205px] items-center gap-1.5 rounded-full border border-[#DCE5E2] bg-white px-3.5 py-1.5 shadow-xs transition hover:border-[#00A878]"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#00A878]" />
          <div className="truncate text-left">
            <span className="text-[12.5px] font-bold text-[#101C35]">
              {activeModelOption?.displayName ?? "Select Model"}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startNewChat}
            aria-label="Start new chat"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-xs transition hover:border-[#00A878]"
          >
            <SquarePen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              void loadUsage();
              setSettingsSheetOpen(true);
            }}
            aria-label="AI Mentor settings"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-xs transition hover:border-[#00A878]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Fallback Banner */}
      {fallbackNotice && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-900">
          <div className="min-w-0">
            <p className="font-semibold">
              Switched to {fallbackNotice.activeLabel}
            </p>
            <p className="truncate text-[11px] text-amber-800">
              {fallbackNotice.requestedProvider
                ? `${fallbackNotice.requestedProvider} reached quota/timeout`
                : fallbackNotice.reason ?? "Automatic failover active"}
            </p>
          </div>
          {fallbackNotice.requestedProvider && (
            <button
              type="button"
              onClick={() => {
                setSelectedProvider(fallbackNotice.requestedProvider ?? null);
                setSelectedModelId(fallbackNotice.requestedModel ?? null);
                setFallbackNotice(null);
              }}
              className="shrink-0 rounded-full bg-[#101C35] px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Return
            </button>
          )}
        </div>
      )}

      {/* Error Banner */}
      {errorBanner && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="shrink-0 rounded-full p-1 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Conversation Thread or Stitch Welcome Screen */}
      <div className="flex-1 space-y-4 pb-44">
        {messages.length === 0 && !streaming ? (
          <div className="flex flex-col items-center pt-5 text-center">
            {/* Deep Navy Branded Sparkle Crest */}
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#101C35] text-[#B8F2D0] shadow-lg ring-4 ring-[#B8F2D0]/50">
              <Sparkles className="h-8 w-8" />
            </div>

            <h1 className="mt-4 font-display text-[23px] font-bold tracking-tight text-[#101C35]">
              Hey! I&apos;m your AI Mentor.
            </h1>
            <p className="mt-1.5 max-w-[300px] text-[13.5px] leading-snug text-[#526781]">
              Ask anything — code, math, career roadmaps, files, or tap the voice wave to talk live.
            </p>

            {/* Student Learning Intelligence Context Pill */}
            {preferences.personalizedLearning && learningContext && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#00A878]/30 bg-[#ECFDF5] px-3 py-1 text-[11.5px] font-semibold text-[#065F46]">
                <BookOpen className="h-3.5 w-3.5 text-[#00A878]" />
                {learningContext.summaryLine}
              </div>
            )}

            {/* Resume Recent Conversation */}
            {latestConversation && (
              <button
                type="button"
                onClick={() => void loadConversationDetail(latestConversation.id)}
                className="mt-3 flex max-w-full items-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-left text-[12px] shadow-xs transition hover:border-[#00A878]"
              >
                <History className="h-3.5 w-3.5 shrink-0 text-[#00A878]" />
                <span className="truncate font-semibold text-[#101C35]">
                  Resume: {latestConversation.title}
                </span>
              </button>
            )}

            {/* Mode Switcher */}
            <div className="mt-5 flex items-center gap-1.5 rounded-full border border-[#DCE5E2] bg-white p-1 shadow-xs">
              {(
                [
                  { id: "career_guide", label: "General & Career" },
                  { id: "code_helper", label: "Code Helper" },
                  { id: "quiz_me", label: "Quiz Me" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                    mode === m.id
                      ? "bg-[#101C35] text-white"
                      : "text-[#526781] hover:text-[#101C35]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Suggestion Pills */}
            <div className="mt-5 flex w-full flex-col gap-2">
              {SUGGESTION_PILLS.map((pill) => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => void executeStreamSend({ text: pill })}
                  className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white px-4 py-3 text-left text-[13px] font-medium text-[#101C35] shadow-xs transition hover:border-[#00A878] hover:bg-[#F5F9F7]"
                >
                  <span className="pr-2">{pill}</span>
                  <ArrowUp className="h-3.5 w-3.5 shrink-0 rotate-45 text-[#00A878]" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const isUser = msg.role === "user";
              const isLastAssistant =
                !isUser && index === messages.length - 1 && !streaming;

              if (isUser) {
                const msgAtts = msg.attachmentsJson ?? [];
                return (
                  <div key={msg.id} className="flex flex-col items-end gap-1.5">
                    {msgAtts.length > 0 && (
                      <div className="flex max-w-[85%] flex-wrap justify-end gap-1.5">
                        {msgAtts.map((att) => (
                          <a
                            key={att.id}
                            href={`/api/mentor/attachments/${att.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#101C35]"
                          >
                            {att.kind === "code" ? (
                              <Code2 className="h-3.5 w-3.5 text-[#00A878]" />
                            ) : (
                              <FileText className="h-3.5 w-3.5 text-[#00A878]" />
                            )}
                            <span className="max-w-[140px] truncate">
                              {att.fileName}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="group relative max-w-[86%] rounded-[22px] rounded-tr-md bg-[#101C35] px-4 py-3 text-[14.5px] leading-relaxed text-white shadow-sm">
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    {!msg.id.startsWith("temp-") && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMessageId(msg.id);
                          setInput(msg.content);
                        }}
                        className="inline-flex items-center gap-1 px-2 text-[11px] font-medium text-[#64748B] hover:text-[#101C35]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    )}
                  </div>
                );
              }

              return (
                <div key={msg.id} className="space-y-1.5">
                  <div className="rounded-[24px] rounded-tl-md border border-[#DCE5E2] bg-white p-4 shadow-xs">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00A878]">
                        <Sparkles className="h-3 w-3" />
                        {msg.modelId ?? "AI Mentor"}
                      </span>
                      {msg.status === "stopped" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Stopped
                        </span>
                      )}
                    </div>

                    <MentorMarkdownRenderer content={msg.content} />
                  </div>

                  {/* Message Action Toolbar */}
                  <div className="flex items-center gap-1 px-1 text-[#64748B]">
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(msg.id, msg.content)}
                      aria-label="Copy response"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium hover:bg-white hover:text-[#101C35]"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#00A878]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>

                    {isLastAssistant && activeConversationId && (
                      <button
                        type="button"
                        onClick={() => {
                          const lastUser = [...messages]
                            .reverse()
                            .find((m) => m.role === "user");
                          if (lastUser) {
                            void executeStreamSend({
                              text: lastUser.content,
                              regenerate: true,
                            });
                          }
                        }}
                        aria-label="Regenerate response"
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium hover:bg-white hover:text-[#101C35]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Regenerate
                      </button>
                    )}

                    {!msg.id.startsWith("ai-") && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg.id, "up")}
                          aria-label="Helpful response"
                          className={`rounded-full p-1.5 transition ${
                            msg.feedback === "up"
                              ? "bg-[#ECFDF5] text-[#00A878]"
                              : "hover:bg-white hover:text-[#101C35]"
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg.id, "down")}
                          aria-label="Unhelpful response"
                          className={`rounded-full p-1.5 transition ${
                            msg.feedback === "down"
                              ? "bg-red-50 text-red-600"
                              : "hover:bg-white hover:text-[#101C35]"
                          }`}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live Streaming Assistant Card */}
            {streaming && (
              <div className="rounded-[24px] rounded-tl-md border border-[#00A878]/40 bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00A878]">
                    <Sparkles className="h-3 w-3 animate-spin" />
                    {streamingModelLabel}
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Streaming...
                  </span>
                </div>
                {streamingText ? (
                  <MentorMarkdownRenderer content={streamingText} />
                ) : (
                  <div className="flex items-center gap-1.5 py-2">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#00A878]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#00A878] [animation-delay:0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#00A878] [animation-delay:0.3s]" />
                  </div>
                )}
              </div>
            )}
          </>
        )}
        <div ref={bottomScrollRef} />
      </div>

      {/* Floating Stitch Composer Positioned Above BottomNav */}
      <div className="fixed bottom-[92px] left-0 right-0 z-30 mx-auto w-full max-w-md px-4">
        {streaming && (
          <div className="mb-2 flex justify-center">
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#101C35] px-4 py-1.5 text-[12px] font-bold text-white shadow-md"
            >
              <Square className="h-3 w-3 fill-current text-[#B8F2D0]" />
              Stop Generating
            </button>
          </div>
        )}

        {editingMessageId && (
          <div className="mb-1.5 flex items-center justify-between rounded-t-2xl border border-b-0 border-[#00A878]/40 bg-[#ECFDF5] px-3.5 py-1.5 text-[12px] font-semibold text-[#065F46]">
            <span>Editing prompt &amp; regenerating following reply</span>
            <button
              type="button"
              onClick={() => {
                setEditingMessageId(null);
                setInput("");
              }}
              className="underline"
            >
              Cancel
            </button>
          </div>
        )}

        {attachments.length > 0 && (
          <div className="mb-1.5 flex gap-1.5 overflow-x-auto pb-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#DCE5E2] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#101C35] shadow-xs"
              >
                <span className="max-w-[120px] truncate">{att.fileName}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                  }
                  aria-label={`Remove ${att.fileName}`}
                  className="text-[#64748B] hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 rounded-[26px] border border-[#DCE5E2] bg-white px-3 py-2 shadow-[0_10px_30px_-10px_rgba(16,28,53,0.18)] focus-within:border-[#00A878]">
          <button
            type="button"
            onClick={() => setAttachmentSheetOpen(true)}
            aria-label="Open attachments"
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35] transition hover:bg-[#DDF8EC]"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void executeStreamSend({
                  text: input,
                  editMessageId: editingMessageId ?? undefined,
                });
              }
            }}
            placeholder={
              editingMessageId ? "Edit your question..." : "Ask anything..."
            }
            className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-[14px] text-[#101C35] placeholder:text-[#94A3B8] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setVoiceOverlayOpen(true)}
            aria-label="Start voice chat"
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5F9F7] text-[#00A878] transition hover:bg-[#DDF8EC]"
          >
            <AudioLines className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={!input.trim() || streaming}
            onClick={() =>
              void executeStreamSend({
                text: input,
                editMessageId: editingMessageId ?? undefined,
              })
            }
            aria-label="Send message"
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101C35] text-white transition hover:bg-[#00A878] disabled:bg-[#CBD5E1] disabled:text-white/70"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* All 7 Modals / Sheets / Fullscreen Overlays Matching Stitch Designs */}
      <ModelSelectorSheet
        open={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
        models={models}
        selectedProvider={selectedProvider}
        selectedModelId={selectedModelId}
        onSelect={(m) => void handleSelectModel(m)}
      />

      <ConversationHistorySheet
        open={historySheetOpen}
        onClose={() => setHistorySheetOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        loading={historyLoading}
        onSearch={(q) => void loadConversations(q)}
        onSelectConversation={(id) => void loadConversationDetail(id)}
        onNewChat={startNewChat}
        onRenameConversation={async (id, newTitle) => {
          await fetch("/api/mentor", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ conversationId: id, title: newTitle }),
          });
          await loadConversations();
        }}
        onDeleteConversation={async (id) => {
          await fetch(`/api/mentor?conversationId=${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
          if (activeConversationId === id) startNewChat();
          await loadConversations();
        }}
      />

      <AttachmentSheet
        open={attachmentSheetOpen}
        onClose={() => setAttachmentSheetOpen(false)}
        attachments={attachments}
        onUploaded={(att) => setAttachments((prev) => [...prev, att])}
        onRemove={(id) =>
          setAttachments((prev) => prev.filter((a) => a.id !== id))
        }
      />

      <MentorSettingsSheet
        open={settingsSheetOpen}
        onClose={() => setSettingsSheetOpen(false)}
        preferences={preferences}
        learningContext={learningContext}
        usage={usageSummary}
        onUpdatePreferences={handleUpdatePreferences}
        onOpenModelSelector={() => {
          setSettingsSheetOpen(false);
          setModelSheetOpen(true);
        }}
        onOpenVoiceSettings={() => setVoiceSettingsOpen(true)}
        onOpenUsageCredits={() => {
          void loadUsage();
          setUsageSheetOpen(true);
        }}
        onClearAllHistory={async () => {
          await fetch("/api/mentor?all=1", { method: "DELETE" });
          startNewChat();
          await loadConversations();
        }}
      />

      <VoiceSettingsSheet
        open={voiceSettingsOpen}
        onClose={() => setVoiceSettingsOpen(false)}
        preferences={preferences}
        onUpdate={handleUpdatePreferences}
      />

      <UsageCreditsSheet
        open={usageSheetOpen}
        onClose={() => setUsageSheetOpen(false)}
        usage={usageSummary}
        loading={usageLoading}
      />

      <VoiceChatOverlay
        open={voiceOverlayOpen}
        onClose={() => {
          setVoiceOverlayOpen(false);
          if (activeConversationId) {
            void loadConversationDetail(activeConversationId);
          }
          void Promise.all([loadConversations(), loadUsage()]);
        }}
        onOpenSettings={() => setVoiceSettingsOpen(true)}
        conversationId={activeConversationId}
        onConversationSync={(id) => setActiveConversationId(id)}
        preferences={preferences}
        selectedProvider={selectedProvider}
        selectedModelId={selectedModelId}
      />
    </div>
  );
}

function overrideOr(
  override: string | undefined,
  fallback: string | null,
): string | null {
  return override !== undefined ? override : fallback;
}

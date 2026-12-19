"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUp,
  Compass,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { MentorRobotWave } from "@/features/dashboard/mentor-robot";
import { apiFetch } from "@/lib/api-client";

type MentorMode = "career_guide" | "code_helper" | "quiz_me";

interface ConversationSummary {
  id: string;
  title: string;
  mode: MentorMode;
  contextType: string;
  updatedAt: string;
}

interface ChatItem {
  id?: string;
  role: "user" | "assistant";
  content: string;
  status?: string;
  createdAt?: string;
}

const mentorModes: Array<{ id: MentorMode; label: string }> = [
  { id: "career_guide", label: "Career Guide" },
  { id: "code_helper", label: "Code Helper" },
  { id: "quiz_me", label: "Quiz Me" },
];

const promptChips = [
  "What should I build next for my career roadmap?",
  "Explain REST vs GraphQL with trade-offs",
  "Quiz me on SQL transactions & indexing",
];

function renderMessageContent(content: string) {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts.map((part, i) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const cleaned = part.replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, "");
      return (
        <pre
          key={i}
          className="my-2 overflow-x-auto rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-xs leading-relaxed text-[var(--cg-code-text)]"
        >
          <code>{cleaned}</code>
        </pre>
      );
    }
    return (
      <p key={i} className="whitespace-pre-wrap text-sm leading-relaxed">
        {part}
      </p>
    );
  });
}

export default function MentorPage() {
  const [mode, setMode] = useState<MentorMode>("career_guide");
  const [roleTitle, setRoleTitle] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | undefined
  >();
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ conversations: ConversationSummary[] }>("/api/mentor"),
      apiFetch<{ roadmap: { roleTitle: string } | null }>("/api/roadmap"),
    ])
      .then(([mentorRes, roadmapRes]) => {
        if (!active) return;
        setConversations(mentorRes.conversations);
        setRoleTitle(roadmapRes.roadmap?.roleTitle ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function selectConversation(id: string) {
    setError(null);
    setLoadingThread(true);
    try {
      const res = await apiFetch<{
        conversation: ConversationSummary;
        messages: ChatItem[];
      }>(`/api/mentor?conversationId=${encodeURIComponent(id)}`);
      setActiveConversationId(res.conversation.id);
      if (res.conversation.mode) {
        setMode(res.conversation.mode);
      }
      setMessages(res.messages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load conversation.",
      );
    } finally {
      setLoadingThread(false);
    }
  }

  function startNewChat() {
    setActiveConversationId(undefined);
    setMessages([]);
    setError(null);
  }

  async function handleDeleteConversation(id: string) {
    setError(null);
    try {
      await apiFetch(`/api/mentor?conversationId=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        startNewChat();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete conversation.",
      );
    }
  }

  async function sendText(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;
    setInput("");
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setSending(true);

    try {
      const res = await apiFetch<{
        conversationId: string | null;
        mode: MentorMode;
        reply: string;
      }>("/api/mentor", {
        method: "POST",
        body: JSON.stringify({
          conversationId: activeConversationId,
          mode,
          contextType: roleTitle ? "role" : "general",
          message: text,
        }),
      });

      if (res.conversationId && res.conversationId !== activeConversationId) {
        setActiveConversationId(res.conversationId);
        apiFetch<{ conversations: ConversationSummary[] }>("/api/mentor")
          .then((listRes) => setConversations(listRes.conversations))
          .catch(() => {});
      }
      setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "AI Mentor provider is unavailable.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendText(input);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-20">
      {/* AI Mentor Identity Banner */}
      <section aria-label="AI Mentor Status">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/92 p-3.5 shadow-sm backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--cg-mint-glow)] bg-[var(--cg-surface-muted)]">
              <MentorRobotWave className="h-11 w-12" />
              <span
                className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full bg-[var(--cg-emerald-accent)] ring-2 ring-[var(--cg-surface)]"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-headline truncate text-base font-bold text-[var(--cg-text)]">
                CampusGrow AI Mentor
              </h1>
              <p className="font-body truncate text-xs text-[var(--cg-text-muted)]">
                {roleTitle ?? "General Engineering Track"}
              </p>
            </div>
          </div>

          <Link
            href="/careers"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--cg-mint-glow)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-mint)]"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Careers
          </Link>
        </div>
      </section>

      {/* Mentor Mode Switcher */}
      <section aria-label="Mentor Modes">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/85 p-1 backdrop-blur-md">
          {mentorModes.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-lg px-2 py-2 text-center font-label text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--cg-cta-dark-bg)] text-[var(--cg-cta-dark-text)] shadow-xs"
                    : "text-[var(--cg-text-muted)] hover:text-[var(--cg-text)]"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Conversation Switcher */}
      <section aria-label="Conversation History" className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={startNewChat}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 font-label text-xs font-semibold ${
            !activeConversationId
              ? "border-[var(--cg-primary)] bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
              : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
          }`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Chat
        </button>

        {conversations.map((c) => (
          <div
            key={c.id}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border pl-3 pr-1.5 py-1 ${
              activeConversationId === c.id
                ? "border-[var(--cg-primary)] bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]"
                : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
            }`}
          >
            <button
              type="button"
              onClick={() => void selectConversation(c.id)}
              className="max-w-[140px] truncate font-label text-xs font-medium"
            >
              {c.title}
            </button>
            <button
              type="button"
              aria-label={`Delete conversation ${c.title}`}
              onClick={() => void handleDeleteConversation(c.id)}
              className="rounded-full p-1 text-[var(--cg-text-muted)] hover:text-[var(--cg-danger)]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ))}
      </section>

      {error && (
        <StatusBanner
          variant="error"
          title="AI Mentor notice"
          description={error}
        />
      )}

      {/* Conversation Thread */}
      <section aria-label="Mentor Conversation" className="flex flex-col gap-3">
        {loadingThread ? (
          <StatusBanner variant="loading" title="Loading conversation..." />
        ) : messages.length === 0 ? (
          <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cg-primary)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Ready to help · Verify generated code with tests</span>
            </div>
            <p className="mt-2 font-body text-sm text-[var(--cg-text)]">
              Ask about system design, debugging, career choices, or concepts from your roadmap.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {promptChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendText(chip)}
                  className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-1.5 text-left font-label text-xs font-semibold text-[var(--cg-text)] hover:border-[var(--cg-emerald-accent)]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, idx) =>
            m.role === "user" ? (
              <div key={idx} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--cg-hero-bg)] px-4 py-3 text-[var(--cg-hero-text)] shadow-sm">
                  <p className="font-body text-sm leading-relaxed">{m.content}</p>
                </div>
              </div>
            ) : (
              <div key={idx} className="flex items-start gap-2.5">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--cg-mint-glow)] bg-[var(--cg-surface-muted)]">
                  <MentorRobotWave className="h-7 w-8" />
                </div>
                <article className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-4 shadow-sm">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
                      AI Mentor · {mode.replace("_", " ")}
                    </span>
                  </div>
                  <div className="space-y-2 text-[var(--cg-text)]">
                    {renderMessageContent(m.content)}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/careers"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-cta-dark-bg)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)]"
                    >
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Explore Career
                    </Link>
                    <Link
                      href="/studio"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-mint-glow)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-mint)]"
                    >
                      Open Studio
                    </Link>
                  </div>
                </article>
              </div>
            ),
          )
        )}
      </section>

      {/* Docked Composer Above Floating Bottom Bar */}
      <div className="fixed bottom-24 left-4 right-4 z-40 mx-auto max-w-[368px]">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 px-3 py-1.5 shadow-md backdrop-blur-xl"
        >
          <input
            type="text"
            aria-label="Ask AI Mentor"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI Mentor anything..."
            className="flex-1 border-none bg-transparent px-2 py-1.5 font-body text-sm text-[var(--cg-text)] placeholder:text-[var(--cg-text-muted)] focus:outline-none focus:ring-0"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cg-primary)] text-[var(--cg-on-primary)] transition-transform duration-150 hover:bg-[var(--cg-primary-hover)] active:scale-[0.96] disabled:opacity-50"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

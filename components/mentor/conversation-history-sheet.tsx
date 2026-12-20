"use client";

import {
  Check,
  Edit3,
  MessageSquare,
  Mic,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { MentorConversationSummary } from "./types";

function getDateBucket(isoDate: string): string {
  const d = new Date(isoDate);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startYesterday = new Date(startToday);
  startYesterday.setDate(startYesterday.getDate() - 1);
  const startWeek = new Date(startToday);
  startWeek.setDate(startWeek.getDate() - 7);

  if (d >= startToday) return "Today";
  if (d >= startYesterday) return "Yesterday";
  if (d >= startWeek) return "Previous 7 Days";
  return "Older";
}

export function ConversationHistorySheet({
  open,
  onClose,
  conversations,
  activeConversationId,
  loading,
  onSearch,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
}: {
  open: boolean;
  onClose: () => void;
  conversations: MentorConversationSummary[];
  activeConversationId: string | null;
  loading: boolean;
  onSearch: (q: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onNewChat: () => void;
  onRenameConversation: (conversationId: string, newTitle: string) => Promise<void>;
  onDeleteConversation: (conversationId: string) => Promise<void>;
}) {
  const [searchValue, setSearchValue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const sections = useMemo(() => {
    const order = ["Today", "Yesterday", "Previous 7 Days", "Older"];
    const grouped: Record<string, MentorConversationSummary[]> = {};
    for (const c of conversations) {
      const bucket = getDateBucket(c.updatedAt);
      if (!grouped[bucket]) grouped[bucket] = [];
      grouped[bucket]!.push(c);
    }
    return order
      .filter((label) => (grouped[label]?.length ?? 0) > 0)
      .map((label) => ({ label, items: grouped[label]! }));
  }, [conversations]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#101C35]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Conversation History"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex h-[88vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#F5F9F7] shadow-2xl">
        {/* Header */}
        <div className="rounded-t-[28px] border-b border-[#DCE5E2] bg-white px-5 pb-4 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold tracking-tight text-[#101C35]">
              Conversations
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-full bg-[#101C35] px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#1E2E4F]"
              >
                <Plus className="h-3.5 w-3.5 text-[#B8F2D0]" />
                New Chat
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close history"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#DCE5E2] bg-[#F6FAF8] px-3.5 py-2.5 focus-within:border-[#00A878]">
            <Search className="h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => {
                setSearchValue(e.target.value);
                onSearch(e.target.value);
              }}
              placeholder="Search past topics, code, or models..."
              className="w-full bg-transparent text-[13.5px] text-[#101C35] placeholder:text-[#94A3B8] focus:outline-none"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-20 animate-pulse rounded-2xl bg-white/80"
                />
              ))}
            </div>
          ) : sections.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#DCE5E2] bg-white p-8 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-[#00A878]" />
              <p className="mt-2 text-[14px] font-semibold text-[#101C35]">
                No conversations found
              </p>
              <p className="mt-1 text-[12px] text-[#64748B]">
                Start a fresh chat with your AI Mentor to build your learning timeline.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.label} className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  {section.label}
                </h3>
                <div className="space-y-2">
                  {section.items.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          isActive
                            ? "border-[#00A878] bg-[#ECFDF5]/60"
                            : "border-[#E2E8F0] bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5F9F7] text-[#00A878]">
                              {conv.mode === "voice" ? (
                                <Mic className="h-4 w-4" />
                              ) : (
                                <MessageSquare className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              {isEditing ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className="w-full rounded-lg border border-[#00A878] bg-white px-2 py-1 text-[13px] font-semibold text-[#101C35] focus:outline-none"
                                    autoFocus
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (editTitle.trim()) {
                                        await onRenameConversation(
                                          conv.id,
                                          editTitle.trim(),
                                        );
                                      }
                                      setEditingId(null);
                                    }}
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#00A878] text-white"
                                    aria-label="Save title"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectConversation(conv.id);
                                    onClose();
                                  }}
                                  className="w-full text-left"
                                >
                                  <p className="truncate text-[13.5px] font-semibold text-[#101C35]">
                                    {conv.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                                    {conv.selectedModel && (
                                      <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-medium text-[#334155]">
                                        {conv.selectedModel}
                                      </span>
                                    )}
                                    <span>
                                      {new Date(conv.updatedAt).toLocaleTimeString(
                                        [],
                                        { hour: "2-digit", minute: "2-digit" },
                                      )}
                                    </span>
                                  </div>
                                </button>
                              )}
                            </div>
                          </div>

                          {!isEditing && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(conv.id);
                                  setEditTitle(conv.title);
                                }}
                                aria-label="Rename conversation"
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#101C35]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void onDeleteConversation(conv.id)}
                                aria-label="Delete conversation"
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#64748B] transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

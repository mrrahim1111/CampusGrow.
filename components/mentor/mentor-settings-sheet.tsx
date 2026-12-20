"use client";

import {
  BookOpen,
  ChevronRight,
  Cpu,
  Mic,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import type {
  MentorPreferencesData,
  StudentLearningContextView,
  UsageAndCreditsData,
} from "./types";

export function MentorSettingsSheet({
  open,
  onClose,
  preferences,
  learningContext,
  usage,
  onUpdatePreferences,
  onOpenModelSelector,
  onOpenVoiceSettings,
  onOpenUsageCredits,
  onClearAllHistory,
}: {
  open: boolean;
  onClose: () => void;
  preferences: MentorPreferencesData;
  learningContext: StudentLearningContextView | null;
  usage: UsageAndCreditsData | null;
  onUpdatePreferences: (patch: Partial<MentorPreferencesData>) => Promise<void>;
  onOpenModelSelector: () => void;
  onOpenVoiceSettings: () => void;
  onOpenUsageCredits: () => void;
  onClearAllHistory: () => Promise<void>;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#101C35]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Mentor Settings"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#F5F9F7] shadow-2xl">
        <div className="rounded-t-[28px] border-b border-[#DCE5E2] bg-white px-5 pb-3 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold tracking-tight text-[#101C35]">
              AI Mentor Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mentor settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-8">
          {/* Deep Navy Usage & Credits Link Card */}
          <button
            type="button"
            onClick={onOpenUsageCredits}
            className="flex w-full items-center justify-between rounded-[22px] bg-[#101C35] p-4 text-left text-white shadow-md transition hover:bg-[#192A4D]"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8F2D0]">
                CampusGrow Credits
              </p>
              <p className="mt-0.5 text-[20px] font-bold">
                {(usage?.account.balance ?? 4000).toLocaleString()} Credits Left
              </p>
              <p className="text-[11.5px] text-white/75">
                Tap for breakdown by feature &amp; model
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-[#B8F2D0]" />
          </button>

          {/* Model & Voice Navigation */}
          <div className="divide-y divide-[#F1F5F9] rounded-[22px] border border-[#DCE5E2] bg-white">
            <button
              type="button"
              onClick={onOpenModelSelector}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F9F7] text-[#00A878]">
                  <Cpu className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13.5px] font-semibold text-[#101C35]">
                    Default AI Model
                  </p>
                  <p className="text-[11.5px] text-[#64748B]">
                    {preferences.defaultModel ?? "Auto Free-First Router"}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
            </button>

            <button
              type="button"
              onClick={onOpenVoiceSettings}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F9F7] text-[#00A878]">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13.5px] font-semibold text-[#101C35]">
                    Voice Preferences
                  </p>
                  <p className="text-[11.5px] text-[#64748B]">
                    {preferences.voiceName} • {preferences.voiceLanguage.toUpperCase()} •{" "}
                    {preferences.speakingSpeed}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
            </button>
          </div>

          {/* Response Style */}
          <div className="rounded-[22px] border border-[#DCE5E2] bg-white p-4">
            <p className="text-[13.5px] font-semibold text-[#101C35]">
              Response Style
            </p>
            <p className="mb-3 text-[11.5px] text-[#64748B]">
              Choose how detailed your mentor replies should be
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["concise", "balanced", "detailed"] as const).map((style) => {
                const active = preferences.responseStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => void onUpdatePreferences({ responseStyle: style })}
                    className={`rounded-2xl border py-2 text-[12.5px] font-semibold capitalize transition ${
                      active
                        ? "border-[#00A878] bg-[#101C35] text-white"
                        : "border-[#DCE5E2] bg-[#F5F9F7] text-[#334155]"
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personalized Learning Intelligence */}
          <div className="rounded-[22px] border border-[#DCE5E2] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A878]">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13.5px] font-semibold text-[#101C35]">
                    Personalized Learning
                  </p>
                  <p className="text-[11.5px] text-[#64748B]">
                    Use your career roadmap &amp; skills context
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.personalizedLearning}
                onClick={() =>
                  void onUpdatePreferences({
                    personalizedLearning: !preferences.personalizedLearning,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  preferences.personalizedLearning ? "bg-[#00A878]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    preferences.personalizedLearning
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {learningContext && (
              <div className="mt-3 rounded-2xl bg-[#F5F9F7] p-3 text-[12px] text-[#334155]">
                <p className="flex items-center gap-1.5 font-semibold text-[#101C35]">
                  <Sparkles className="h-3.5 w-3.5 text-[#00A878]" />
                  {learningContext.summaryLine}
                </p>
                {learningContext.currentStepTitle && (
                  <p className="mt-1 text-[11.5px] text-[#64748B]">
                    Focus: {learningContext.currentStepTitle}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* History & Privacy */}
          <div className="rounded-[22px] border border-[#DCE5E2] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F9F7] text-[#101C35]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13.5px] font-semibold text-[#101C35]">
                    Save Chat History
                  </p>
                  <p className="text-[11.5px] text-[#64748B]">
                    All keys stay server-side; user-isolated data
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.mentorHistoryEnabled}
                onClick={() =>
                  void onUpdatePreferences({
                    mentorHistoryEnabled: !preferences.mentorHistoryEnabled,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  preferences.mentorHistoryEnabled ? "bg-[#00A878]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    preferences.mentorHistoryEnabled
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Clear All History */}
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white py-3 text-[13.5px] font-bold text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Clear All History
            </button>
          ) : (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-center">
              <p className="text-[12.5px] font-semibold text-red-800">
                Permanently delete all conversations?
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 rounded-xl border border-[#DCE5E2] bg-white py-2 text-[12.5px] font-semibold text-[#101C35]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={async () => {
                    setClearing(true);
                    try {
                      await onClearAllHistory();
                      setConfirmClear(false);
                      onClose();
                    } finally {
                      setClearing(false);
                    }
                  }}
                  className="flex-1 rounded-xl bg-red-600 py-2 text-[12.5px] font-bold text-white"
                >
                  {clearing ? "Clearing..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

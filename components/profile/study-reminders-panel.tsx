"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Save,
  Sparkles,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";
import type {
  LearningPace,
  StudentPreferencesDto,
  StudyDay,
} from "./types";

interface StudyRemindersPanelProps {
  preferences: StudentPreferencesDto;
  onBack: () => void;
  onSaved: (updated: StudentPreferencesDto) => void;
}

const STUDY_DAYS: StudyDay[] = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const DAILY_DURATION_OPTIONS = [20, 30, 45, 60, 90, 120];
const WEEKLY_GOAL_OPTIONS = [3, 5, 6, 8, 10, 14];

const PACE_OPTIONS: Array<{
  id: LearningPace;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    id: "light",
    label: "Relaxed",
    badge: "Flexible",
    description:
      "Flexible learning schedule, lighter daily targets, and extra time per topic.",
  },
  {
    id: "steady",
    label: "Balanced",
    badge: "Recommended",
    description:
      "Moderate daily learning targets designed for steady semester-long progress.",
  },
  {
    id: "intensive",
    label: "Intensive",
    badge: "Accelerated",
    description:
      "Higher daily targets and an accelerated pace for rapid skill mastery.",
  },
];

type BrowserPermissionState = NotificationPermission | "unsupported";

function readNotificationPermission(): BrowserPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function StudyRemindersPanel({
  preferences,
  onBack,
  onSaved,
}: StudyRemindersPanelProps) {
  const [learningPace, setLearningPace] = useState<LearningPace>(
    preferences.learningPace,
  );
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(
    preferences.remindersEnabled,
  );
  const [preferredStudyTime, setPreferredStudyTime] = useState<string>(
    preferences.preferredStudyTime || "19:00",
  );
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState<number>(
    preferences.dailyStudyMinutes || 45,
  );
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(
    preferences.weeklyGoalHours || 6,
  );
  const [preferredStudyDays, setPreferredStudyDays] = useState<StudyDay[]>(
    preferences.preferredStudyDays?.length
      ? preferences.preferredStudyDays
      : ["Mon", "Wed", "Fri", "Sat"],
  );
  const [emailNotifications, setEmailNotifications] = useState<boolean>(
    preferences.emailNotifications,
  );
  const [mentorHistoryEnabled, setMentorHistoryEnabled] = useState<boolean>(
    preferences.mentorHistoryEnabled,
  );

  const [permission, setPermission] = useState<BrowserPermissionState>("default");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setPermission(readNotificationPermission());
    });
    return () => {
      active = false;
    };
  }, []);

  function toggleStudyDay(day: StudyDay) {
    if (preferredStudyDays.includes(day)) {
      if (preferredStudyDays.length === 1) {
        return; // keep at least one day selected
      }
      setPreferredStudyDays(preferredStudyDays.filter((d) => d !== day));
    } else {
      const next = STUDY_DAYS.filter(
        (d) => d === day || preferredStudyDays.includes(d),
      );
      setPreferredStudyDays(next);
    }
  }

  async function requestBrowserNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      setRemindersEnabled(true);
      setSuccess(
        "Browser notifications enabled. Save preferences to apply your schedule.",
      );
    } else if (result === "denied") {
      setError(
        "Browser notification permission was denied. Your study schedule still saves in the database, or you can re-enable alerts in browser site settings.",
      );
    }
  }

  function sendTestNotification() {
    if (permission !== "granted" || !("Notification" in window)) return;
    new Notification("CampusGrow Study Reminder", {
      body: `Test reminder: ${dailyStudyMinutes}-minute ${PACE_OPTIONS.find((p) => p.id === learningPace)?.label ?? "Balanced"} study session.`,
      icon: "/icon.jpg",
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await apiFetch<{ preferences: StudentPreferencesDto }>(
        "/api/preferences",
        {
          method: "PATCH",
          body: JSON.stringify({
            theme: "light",
            learningPace,
            remindersEnabled,
            preferredStudyTime,
            dailyStudyMinutes,
            weeklyGoalHours,
            preferredStudyDays,
            emailNotifications,
            mentorHistoryEnabled,
          }),
        },
      );

      onSaved(res.preferences);
      window.dispatchEvent(
        new CustomEvent("cg:preferences-updated", { detail: res.preferences }),
      );

      if (remindersEnabled && permission === "denied") {
        setSuccess(
          "Preferences saved, but browser notifications remain blocked by browser permissions.",
        );
      } else {
        setSuccess("Study reminders and learning pace saved.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save study preferences.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--cg-text)] transition hover:bg-[var(--cg-surface-muted)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Profile
        </button>
        <h1 className="text-base font-bold text-[var(--cg-navy)]">
          Study Reminders &amp; Pace
        </h1>
        <span className="w-16" />
      </div>

      {error && (
        <StatusBanner
          variant="error"
          title="Reminder setup notice"
          description={error}
        />
      )}
      {success && (
        <StatusBanner
          variant="success"
          title="Preferences updated"
          description={success}
        />
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        {/* Learning Pace Selector */}
        <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--cg-navy)]">
            <Gauge className="h-4 w-4 text-[#00A878]" aria-hidden="true" />
            Learning Pace
          </div>
          <div className="mt-3 space-y-2.5">
            {PACE_OPTIONS.map((opt) => {
              const selected = learningPace === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLearningPace(opt.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition ${
                    selected
                      ? "border-[#00A878] bg-[#B8F2D0]/25"
                      : "border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/50 hover:border-[#00A878]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--cg-navy)]">
                      {opt.id === "intensive" ? (
                        <Flame className="h-3.5 w-3.5 text-[#00A878]" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#00A878]" />
                      )}
                      {opt.label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        selected
                          ? "bg-[#00A878] text-white"
                          : "bg-white text-[var(--cg-text-muted)]"
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Study Schedule & Targets */}
        <section className="space-y-4 rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--cg-navy)]">
                <Clock className="h-4 w-4 text-[#00A878]" aria-hidden="true" />
                Study Reminders
              </p>
              <p className="mt-0.5 text-xs text-[var(--cg-text-muted)]">
                Trigger browser study reminders at your preferred time
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={remindersEnabled}
              onClick={() => setRemindersEnabled((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                remindersEnabled ? "bg-[#00A878]" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  remindersEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <label className="block text-xs font-semibold text-[var(--cg-text)]">
            Preferred Study Time
            <input
              type="time"
              value={preferredStudyTime}
              onChange={(e) => setPreferredStudyTime(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm font-semibold text-[var(--cg-text)]"
            />
          </label>

          <div>
            <p className="text-xs font-semibold text-[var(--cg-text)]">
              Daily Study Duration
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DAILY_DURATION_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyStudyMinutes(mins)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    dailyStudyMinutes === mins
                      ? "bg-[#101C35] text-white"
                      : "border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text)]"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[var(--cg-text)]">
              Weekly Learning Goal
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WEEKLY_GOAL_OPTIONS.map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setWeeklyGoalHours(hrs)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    weeklyGoalHours === hrs
                      ? "bg-[#101C35] text-white"
                      : "border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text)]"
                  }`}
                >
                  {hrs} hrs/wk
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[var(--cg-text)]">
              Preferred Study Days
            </p>
            <div className="mt-2 grid grid-cols-7 gap-1.5">
              {STUDY_DAYS.map((day) => {
                const active = preferredStudyDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleStudyDay(day)}
                    className={`rounded-xl py-2 text-[11px] font-bold transition ${
                      active
                        ? "bg-[#00A878] text-white"
                        : "border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Browser Notification Status */}
        <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
          <div className="flex items-start gap-3">
            {permission === "granted" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00A878]" />
            ) : permission === "denied" ? (
              <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cg-danger)]" />
            ) : (
              <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cg-navy)]" />
            )}
            <div className="flex-1 text-xs">
              <p className="font-bold text-[var(--cg-navy)]">
                Browser Notifications:{" "}
                <span className="capitalize">
                  {permission === "unsupported" ? "Not supported" : permission}
                </span>
              </p>
              <p className="mt-1 leading-relaxed text-[var(--cg-text-muted)]">
                {permission === "granted"
                  ? "Study reminders trigger automatically while CampusGrow is open. Browser timers cannot fire if the browser/app is completely closed."
                  : permission === "denied"
                    ? "Notifications are blocked in your browser settings. Enable notifications for this site to receive live study alerts."
                    : "Grant notification permission so CampusGrow can alert you at your chosen study time while open."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {permission === "default" && (
                  <button
                    type="button"
                    onClick={() => void requestBrowserNotifications()}
                    className="rounded-xl bg-[#101C35] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Enable Browser Notifications
                  </button>
                )}
                {permission === "granted" && (
                  <button
                    type="button"
                    onClick={sendTestNotification}
                    className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2 text-xs font-bold text-[var(--cg-navy)]"
                  >
                    Send Test Notification
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[var(--cg-border)] pt-3.5 text-xs">
            <label className="flex items-center justify-between gap-2 font-medium text-[var(--cg-text)]">
              <span>Email study &amp; milestone updates</span>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="h-4 w-4 accent-[#00A878]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 font-medium text-[var(--cg-text)]">
              <span>Save AI Mentor learning history</span>
              <input
                type="checkbox"
                checked={mentorHistoryEnabled}
                onChange={(e) => setMentorHistoryEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#00A878]"
              />
            </label>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00A878] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#008C63] disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving Preferences..." : "Save Study Reminders & Pace"}
        </button>
      </form>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { StudentPreferencesDto, StudyDay } from "./types";

const WEEKDAY_NAMES: StudyDay[] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

function getLocalClock(now: Date) {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return {
    dateKey: `${yyyy}-${mm}-${dd}`,
    hhmm: `${hh}:${min}`,
    dayName: WEEKDAY_NAMES[now.getDay()] ?? "Mon",
  };
}

export function StudyReminderScheduler() {
  const [prefs, setPrefs] = useState<StudentPreferencesDto | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ preferences: StudentPreferencesDto }>("/api/preferences")
      .then((res) => {
        if (active) setPrefs(res.preferences);
      })
      .catch(() => {});

    function handleUpdate(event: Event) {
      const custom = event as CustomEvent<StudentPreferencesDto>;
      if (custom.detail) {
        setPrefs(custom.detail);
      }
    }

    window.addEventListener("cg:preferences-updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("cg:preferences-updated", handleUpdate);
    };
  }, []);

  useEffect(() => {
    if (!prefs?.remindersEnabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    function checkAndNotify() {
      if (!prefs?.remindersEnabled || Notification.permission !== "granted") {
        return;
      }
      const { dateKey, hhmm, dayName } = getLocalClock(new Date());
      const days = prefs.preferredStudyDays ?? [];
      if (!days.includes(dayName)) return;
      if (prefs.preferredStudyTime !== hhmm) return;

      const sentKey = `cg_reminder_sent_${dateKey}_${hhmm}`;
      try {
        if (localStorage.getItem(sentKey)) return;
        localStorage.setItem(sentKey, "1");
      } catch {
        // Proceed cleanly if storage restricted
      }

      new Notification("CampusGrow Study Reminder", {
        body: `Time for your ${prefs.dailyStudyMinutes}-minute study session!`,
        icon: "/icon.jpg",
      });
    }

    checkAndNotify();
    const timer = window.setInterval(checkAndNotify, 20_000);
    return () => window.clearInterval(timer);
  }, [prefs]);

  return null;
}

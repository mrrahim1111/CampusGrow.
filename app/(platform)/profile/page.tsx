"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  Camera,
  ChevronRight,
  Compass,
  Download,
  Flame,
  LogOut,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  Verified,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { calculateAgeFromDob, MINIMUM_STUDENT_AGE } from "@/lib/validation/age";

interface RoleItem {
  id: string;
  slug: string;
  title: string;
  family: string;
  summary: string;
  dayToDay: string;
  skills: Array<{ slug: string; name: string; importance: string }>;
}

interface DashboardStats {
  completedLessons: number;
  cgPoints: number;
  streakDays: number;
  assessmentAttemptsCount: number;
}

type OpenSection = "none" | "academic" | "preferences" | "roles" | "delete";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<OpenSection>("none");

  // Profile fields
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [branch, setBranch] = useState("");
  const [college, setCollege] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [semester, setSemester] = useState(1);
  const [savingProfile, setSavingProfile] = useState(false);

  // Real dashboard stats
  const [stats, setStats] = useState<DashboardStats>({
    completedLessons: 0,
    cgPoints: 0,
    streakDays: 0,
    assessmentAttemptsCount: 0,
  });

  // Preferences fields
  const [learningPace, setLearningPace] = useState<
    "light" | "steady" | "intensive"
  >("steady");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [mentorHistoryEnabled, setMentorHistoryEnabled] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Role Explorer
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [activeRoleTitle, setActiveRoleTitle] = useState<string | null>(null);
  const [roleQuery, setRoleQuery] = useState("");
  const [selectingRole, setSelectingRole] = useState<string | null>(null);

  // Account delete confirmation
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{
        profile: {
          fullName: string;
          dateOfBirth: string;
          branch: string;
          college: string;
          yearOfStudy: number;
          semester: number;
        } | null;
        account: { email: string; name: string; image?: string | null };
      }>("/api/profile"),
      apiFetch<{
        preferences: {
          learningPace: "light" | "steady" | "intensive";
          emailNotifications: boolean;
          mentorHistoryEnabled: boolean;
        };
      }>("/api/preferences"),
      apiFetch<{ roles: RoleItem[] }>("/api/roles"),
      apiFetch<{ roadmap: { roleTitle: string } | null }>("/api/roadmap"),
      apiFetch<{ stats: DashboardStats }>("/api/dashboard").catch(() => null),
    ])
      .then(([profRes, prefRes, rolesRes, roadmapRes, dashRes]) => {
        if (!active) return;
        setEmail(profRes.account.email);
        setAvatarUrl(profRes.account.image ?? null);
        setFullName(profRes.profile?.fullName ?? profRes.account.name ?? "");
        setDateOfBirth(profRes.profile?.dateOfBirth ?? "");
        setBranch(profRes.profile?.branch ?? "");
        setCollege(profRes.profile?.college ?? "");
        setYearOfStudy(profRes.profile?.yearOfStudy ?? 1);
        setSemester(profRes.profile?.semester ?? 1);

        setLearningPace(prefRes.preferences.learningPace);
        setEmailNotifications(prefRes.preferences.emailNotifications);
        setMentorHistoryEnabled(prefRes.preferences.mentorHistoryEnabled);

        setRoles(rolesRes.roles);
        setActiveRoleTitle(roadmapRes.roadmap?.roleTitle ?? null);
        if (dashRes?.stats) {
          setStats(dashRes.stats);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Sign in to view your profile.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const derivedAge = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
    try {
      return calculateAgeFromDob(dateOfBirth);
    } catch {
      return null;
    }
  }, [dateOfBirth]);

  const filteredRoles = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.family.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q),
    );
  }, [roles, roleQuery]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSavedMsg(null);
    setSavingAvatar(true);

    try {
      const bitmap = await createImageBitmap(file);
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      const minSide = Math.min(bitmap.width, bitmap.height);
      const sx = (bitmap.width - minSide) / 2;
      const sy = (bitmap.height - minSide) / 2;
      ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
      bitmap.close();

      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      const res = await apiFetch<{ image: string | null }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: dataUrl }),
      });
      setAvatarUrl(res.image);
      window.dispatchEvent(
        new CustomEvent("cg-avatar-change", { detail: res.image }),
      );
      setSavedMsg("Profile picture updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload profile picture.",
      );
    } finally {
      setSavingAvatar(false);
      e.target.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setError(null);
    setSavedMsg(null);
    setSavingAvatar(true);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: null }),
      });
      setAvatarUrl(null);
      window.dispatchEvent(
        new CustomEvent("cg-avatar-change", { detail: null }),
      );
      setSavedMsg("Profile picture removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove profile picture.",
      );
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSavingProfile(true);
    try {
      await apiFetch("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName,
          dateOfBirth,
          branch,
          college,
          yearOfStudy: Number(yearOfStudy),
          semester: Number(semester),
        }),
      });
      setSavedMsg("Profile details updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSavingPrefs(true);
    try {
      await apiFetch("/api/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          learningPace,
          emailNotifications,
          mentorHistoryEnabled,
        }),
      });
      setSavedMsg("Study preferences saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save preferences.",
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleSelectRole(roleSlug: string) {
    setSelectingRole(roleSlug);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await apiFetch<{ role: { title: string } }>(
        "/api/roles/select",
        {
          method: "POST",
          body: JSON.stringify({ roleSlug, selectionSource: "direct" }),
        },
      );
      setActiveRoleTitle(res.role.title);
      setSavedMsg(`Target role updated to ${res.role.title}.`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update target role.",
      );
    } finally {
      setSelectingRole(null);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDeletingAccount(true);
    try {
      await apiFetch("/api/account", {
        method: "DELETE",
        body: JSON.stringify({ confirmEmail: confirmDeleteEmail }),
      });
      await authClient.signOut().catch(() => {});
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete account.",
      );
      setDeletingAccount(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      {error && (
        <StatusBanner variant="error" title="Profile notice" description={error} />
      )}
      {savedMsg && <StatusBanner variant="success" title={savedMsg} />}

      {/* 1. Student Identity Card */}
      <section aria-label="Student Identity">
        <article className="flex flex-col items-center gap-3 rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-5 text-center shadow-sm backdrop-blur-md">
          <div className="relative">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName || "Student"}
                className="h-20 w-20 rounded-full border-2 border-[var(--cg-emerald-accent)] object-cover shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[var(--cg-emerald-accent)] bg-[var(--cg-surface-muted)] text-[var(--cg-primary)] shadow-md">
                <User className="h-9 w-9" aria-hidden="true" />
              </div>
            )}
            <label
              title="Update profile picture"
              className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--cg-surface)] bg-[var(--cg-cta-dark-bg)] text-[var(--cg-cta-dark-text)] shadow-sm"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={savingAvatar}
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-center gap-1.5">
              <h1 className="font-headline text-2xl font-bold text-[var(--cg-text)]">
                {fullName || "Student"}
              </h1>
              <Verified className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
            </div>
            <p className="mt-0.5 font-body text-sm text-[var(--cg-text-muted)]">
              {branch && college
                ? `${branch} · ${college}`
                : email}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full bg-[var(--cg-mint-glow)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-on-mint)]">
              {activeRoleTitle ?? "No target role selected"}
            </span>
            {avatarUrl && (
              <button
                type="button"
                disabled={savingAvatar}
                onClick={handleRemoveAvatar}
                className="rounded-full border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-medium text-[var(--cg-text-muted)] hover:text-[var(--cg-danger)]"
              >
                Remove photo
              </button>
            )}
          </div>

          {/* Real Stats Row */}
          <div className="mt-1 grid w-full grid-cols-3 gap-2 rounded-xl bg-[var(--cg-background)] p-3">
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-headline text-lg font-bold tabular-nums text-[var(--cg-text)]">
                {stats.completedLessons}
              </span>
              <span className="font-label text-[11px] text-[var(--cg-text-muted)]">
                Completed
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5 border-x border-[var(--cg-border)]">
              <span className="font-headline text-lg font-bold tabular-nums text-[var(--cg-primary)]">
                {stats.cgPoints.toLocaleString()}
              </span>
              <span className="font-label text-[11px] text-[var(--cg-text-muted)]">
                CG Points
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-headline text-lg font-bold tabular-nums text-[var(--cg-text)]">
                {stats.streakDays}d
              </span>
              <span className="font-label text-[11px] text-[var(--cg-text-muted)]">
                Streak
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* 2. Recent Milestones */}
      <section aria-label="Earned Milestones" className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
          Recent Milestones
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <article className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-title text-sm font-semibold text-[var(--cg-text)]">
              {stats.assessmentAttemptsCount > 0
                ? `${stats.assessmentAttemptsCount} ${stats.assessmentAttemptsCount === 1 ? "Assessment" : "Assessments"}`
                : "Ready for First Quiz"}
            </h3>
            <p className="font-body text-xs text-[var(--cg-text-muted)]">
              {stats.completedLessons > 0
                ? `${stats.completedLessons} ${stats.completedLessons === 1 ? "lesson" : "lessons"} verified`
                : "Complete a lesson to earn verified points"}
            </p>
          </article>

          <article className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-title text-sm font-semibold text-[var(--cg-text)]">
              {stats.streakDays > 0
                ? `${stats.streakDays}-Day Streak`
                : "Start Your Streak"}
            </h3>
            <p className="font-body text-xs text-[var(--cg-text-muted)]">
              {stats.streakDays > 0 ? "Active daily rhythm" : "Study today to start"}
            </p>
          </article>
        </div>
      </section>

      {/* 3. Preferences & Account Actions List */}
      <section aria-label="Account Settings" className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
          Preferences & Account
        </h2>

        <div className="divide-y divide-[var(--cg-border)] overflow-hidden rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-xs">
          <button
            type="button"
            onClick={() =>
              setOpenSection((s) => (s === "roles" ? "none" : "roles"))
            }
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <Compass className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Career Track & Role Explorer
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenSection((s) => (s === "academic" ? "none" : "academic"))
            }
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-[var(--cg-text)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Edit Academic Profile
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenSection((s) => (s === "preferences" ? "none" : "preferences"))
            }
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-[var(--cg-text)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Study Reminders & Pace
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </button>

          <a
            href="/api/account/export"
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <Download className="h-5 w-5 text-[var(--cg-text)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Export My Data (JSON)
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <LogOut className="h-5 w-5 text-[var(--cg-danger)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-danger)]">
                Sign Out
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenSection((s) => (s === "delete" ? "none" : "delete"))
            }
            className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--cg-surface-muted)]/50"
          >
            <div className="flex items-center gap-3">
              <Trash2 className="h-5 w-5 text-[var(--cg-danger)]" aria-hidden="true" />
              <span className="font-title text-sm font-semibold text-[var(--cg-danger)]">
                Delete Account
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--cg-text-muted)]" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Expandable Panels */}
      {openSection === "academic" && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
        >
          <h3 className="font-headline text-base font-bold">
            Personal & Academic Details
          </h3>
          <p className="text-xs text-[var(--cg-text-muted)]">
            Kept private and never shared publicly or sent to AI providers.
          </p>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
          />
          <input
            readOnly
            value={email}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/50 px-3.5 py-2 text-sm text-[var(--cg-text-muted)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
            />
            <div className="flex items-center rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs text-[var(--cg-text-muted)]">
              {derivedAge !== null
                ? `${derivedAge} yrs (min ${MINIMUM_STUDENT_AGE})`
                : "Enter DOB"}
            </div>
          </div>
          <input
            required
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Engineering branch"
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
          />
          <input
            required
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder="College / University"
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={1}
              max={6}
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(Number(e.target.value))}
              aria-label="Year of study"
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              max={12}
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              aria-label="Semester"
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-sm font-semibold text-[var(--cg-on-primary)]"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>
      )}

      {openSection === "preferences" && (
        <form
          onSubmit={handleSavePreferences}
          className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
        >
          <h3 className="flex items-center gap-2 font-headline text-base font-bold">
            <SlidersHorizontal className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
            Study Preferences
          </h3>
          <select
            aria-label="Learning pace"
            value={learningPace}
            onChange={(e) =>
              setLearningPace(e.target.value as "light" | "steady" | "intensive")
            }
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
          >
            <option value="light">Light (2–3 hrs/week)</option>
            <option value="steady">Steady (5–7 hrs/week)</option>
            <option value="intensive">Intensive (10+ hrs/week)</option>
          </select>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
            />
            Email study reminders
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={mentorHistoryEnabled}
              onChange={(e) => setMentorHistoryEnabled(e.target.checked)}
            />
            Save AI Mentor conversation history
          </label>
          <button
            type="submit"
            disabled={savingPrefs}
            className="w-full rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-sm font-semibold text-[var(--cg-on-primary)]"
          >
            {savingPrefs ? "Saving..." : "Save Preferences"}
          </button>
        </form>
      )}

      {openSection === "roles" && (
        <section className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-base font-bold">Role Explorer</h3>
            <Link
              href="/careers"
              className="font-label text-xs font-semibold text-[var(--cg-primary)] hover:underline"
            >
              Full Catalog →
            </Link>
          </div>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--cg-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search engineering roles..."
              value={roleQuery}
              onChange={(e) => setRoleQuery(e.target.value)}
              className="w-full rounded-full border border-[var(--cg-border)] bg-[var(--cg-background)] py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {filteredRoles.slice(0, 12).map((role) => (
              <article
                key={role.id}
                className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3.5"
              >
                <span className="text-[11px] font-semibold text-[var(--cg-primary)]">
                  {role.family}
                </span>
                <h4 className="font-title text-sm font-semibold">{role.title}</h4>
                <p className="mt-0.5 line-clamp-2 text-xs text-[var(--cg-text-muted)]">
                  {role.summary}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <Link
                    href={`/careers/${role.slug}`}
                    className="rounded-full border border-[var(--cg-border)] px-3 py-1.5 text-xs font-medium"
                  >
                    Curriculum
                  </Link>
                  <button
                    type="button"
                    disabled={selectingRole === role.slug}
                    onClick={() => handleSelectRole(role.slug)}
                    className="flex-1 rounded-full bg-[var(--cg-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--cg-on-primary)]"
                  >
                    {activeRoleTitle === role.title
                      ? "Current Role"
                      : "Set Target Role"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {openSection === "delete" && (
        <form
          onSubmit={handleDeleteAccount}
          className="space-y-3 rounded-2xl border border-[var(--cg-danger)]/40 bg-[var(--cg-surface)] p-5 shadow-sm"
        >
          <h3 className="font-headline text-base font-bold text-[var(--cg-danger)]">
            Permanently Delete Account
          </h3>
          <p className="text-xs text-[var(--cg-text-muted)]">
            This permanently deletes your profile, progress, AI Mentor threads, and Studio workspace files. Type{" "}
            <strong>{email}</strong> to confirm.
          </p>
          <input
            required
            type="email"
            placeholder={email}
            value={confirmDeleteEmail}
            onChange={(e) => setConfirmDeleteEmail(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={deletingAccount}
            className="w-full rounded-full bg-[var(--cg-danger)] px-4 py-2.5 font-label text-sm font-semibold text-white"
          >
            {deletingAccount ? "Deleting Account..." : "Delete My Account"}
          </button>
        </form>
      )}
    </div>
  );
}

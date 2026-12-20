"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  Bell,
  Camera,
  ChevronRight,
  Compass,
  LogOut,
  Trash2,
  User,
  UserPen,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { AcademicProfilePanel } from "@/components/profile/academic-profile-panel";
import { CareerTrackPanel } from "@/components/profile/career-track-panel";
import { StudyRemindersPanel } from "@/components/profile/study-reminders-panel";
import {
  compressAvatarDataUrl,
  type AccountInfoDto,
  type CareerTrackPayload,
  type StudentPreferencesDto,
  type StudentProfileDto,
} from "@/components/profile/types";
import { apiFetch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";

type ActiveView = "home" | "career-track" | "edit-profile" | "reminders";

const PACE_LABELS: Record<StudentPreferencesDto["learningPace"], string> = {
  light: "Relaxed",
  steady: "Balanced",
  intensive: "Intensive",
};

export default function ProfilePage() {
  const router = useRouter();

  const [activeView, setActiveView] = useState<ActiveView>("home");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StudentProfileDto | null>(null);
  const [account, setAccount] = useState<AccountInfoDto | null>(null);
  const [preferences, setPreferences] = useState<StudentPreferencesDto | null>(
    null,
  );
  const [track, setTrack] = useState<CareerTrackPayload | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadTrack = useCallback(async () => {
    setTrackLoading(true);
    setTrackError(null);
    try {
      const res = await apiFetch<{ track: CareerTrackPayload }>(
        "/api/profile/career-track",
      );
      setTrack(res.track);
    } catch (err) {
      setTrackError(
        err instanceof Error ? err.message : "Could not load career track.",
      );
    } finally {
      setTrackLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ profile: StudentProfileDto | null; account: AccountInfoDto }>(
        "/api/profile",
      ),
      apiFetch<{ preferences: StudentPreferencesDto }>("/api/preferences"),
      apiFetch<{ track: CareerTrackPayload }>("/api/profile/career-track"),
    ])
      .then(([profileRes, prefsRes, trackRes]) => {
        if (!active) return;
        setProfile(profileRes.profile);
        setAccount(profileRes.account);
        setPreferences(prefsRes.preferences);
        setTrack(trackRes.track);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load profile data.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleQuickAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    setAvatarError(null);
    try {
      const dataUrl = await compressAvatarDataUrl(file);
      const res = await apiFetch<{ image: string | null }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: dataUrl }),
      });
      setAccount((prev) => (prev ? { ...prev, image: res.image } : prev));
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : "Could not update profile photo.",
      );
    } finally {
      setAvatarBusy(false);
      e.target.value = "";
    }
  }

  async function handleConfirmSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.replace("/sign-in");
      router.refresh();
    } catch (err) {
      setSigningOut(false);
      setError(err instanceof Error ? err.message : "Failed to sign out.");
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch<{ deletedUserId: string }>("/api/account", {
        method: "DELETE",
        body: JSON.stringify({
          confirmEmail: confirmEmail.trim(),
          confirmPhrase: confirmPhrase.trim(),
        }),
      });
      await authClient.signOut().catch(() => {});
      router.replace("/");
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete account.",
      );
      setDeleting(false);
    }
  }

  if (loading && !account) {
    return (
      <div className="pt-4">
        <StatusBanner
          variant="loading"
          title="Loading your CampusGrow profile..."
          description="Fetching your academic profile, career track, and study preferences."
        />
      </div>
    );
  }

  if (activeView === "career-track") {
    return (
      <div className="pt-2">
        <CareerTrackPanel
          track={track}
          loading={trackLoading}
          error={trackError}
          onBack={() => setActiveView("home")}
          onRefresh={loadTrack}
        />
      </div>
    );
  }

  if (activeView === "edit-profile") {
    return (
      <div className="pt-2">
        <AcademicProfilePanel
          profile={profile}
          accountEmail={account?.email ?? ""}
          avatarUrl={account?.image ?? null}
          availableRoles={track?.availableRoles ?? []}
          onBack={() => setActiveView("home")}
          onAvatarSaved={(nextImage) =>
            setAccount((prev) =>
              prev ? { ...prev, image: nextImage } : prev,
            )
          }
          onProfileSaved={async (updated) => {
            setProfile(updated);
            setAccount((prev) =>
              prev ? { ...prev, name: updated.fullName } : prev,
            );
            await loadTrack();
            router.refresh();
          }}
        />
      </div>
    );
  }

  if (activeView === "reminders" && preferences) {
    return (
      <div className="pt-2">
        <StudyRemindersPanel
          preferences={preferences}
          onBack={() => setActiveView("home")}
          onSaved={(updated) => setPreferences(updated)}
        />
      </div>
    );
  }

  const displayName =
    profile?.fullName || account?.name || "CampusGrow Student";
  const careerLabel =
    track?.careerGoal?.title || profile?.careerGoalTitle || "Not selected";
  const paceLabel = preferences
    ? PACE_LABELS[preferences.learningPace]
    : "Balanced";

  return (
    <div className="space-y-5 pb-6 pt-2">
      {error && (
        <StatusBanner
          variant="error"
          title="Profile loading issue"
          description={error}
        />
      )}
      {avatarError && (
        <StatusBanner
          variant="error"
          title="Photo upload issue"
          description={avatarError}
        />
      )}

      {/* Student Profile Summary Hero Card */}
      <section className="rounded-[26px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#B8F2D0] bg-[var(--cg-surface-muted)]">
              {account?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={account.image}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7 text-[var(--cg-text-muted)]" />
              )}
            </div>
            <label
              title="Update profile photo"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#00A878] text-white shadow transition hover:bg-[#008C63]"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleQuickAvatarChange(e)}
                disabled={avatarBusy}
                className="sr-only"
              />
            </label>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold text-[var(--cg-navy)]">
              {displayName}
            </h1>
            <p className="truncate text-xs text-[var(--cg-text-muted)]">
              {account?.email}
            </p>
            {profile ? (
              <p className="mt-1 truncate text-xs font-medium text-[var(--cg-text)]">
                {profile.branch} • {profile.college}
              </p>
            ) : (
              <p className="mt-1 text-xs font-medium text-[#00A878]">
                Complete your academic details in Edit Academic Profile
              </p>
            )}
          </div>
        </div>

        {/* Real Progress Summary Chips */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--cg-border)] pt-3.5 text-center">
          <div className="rounded-2xl bg-[var(--cg-surface-muted)]/70 px-2 py-2.5">
            <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
              Journey
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#00A878]">
              {track?.overview.overallCompletionPercent ?? 0}%
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--cg-surface-muted)]/70 px-2 py-2.5">
            <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
              Courses
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[var(--cg-navy)]">
              {track?.overview.coursesCompleted ?? 0}/
              {track?.overview.totalCourses ?? 0}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--cg-surface-muted)]/70 px-2 py-2.5">
            <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
              Projects
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[var(--cg-navy)]">
              {track?.overview.projectsCompleted ?? 0}
            </p>
          </div>
        </div>

        {profile?.skills && profile.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {profile.skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-[#B8F2D0]/55 px-2.5 py-0.5 text-[11px] font-semibold text-[#006B4C]"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Preferences & Account — Strictly 5 Options */}
      <section className="overflow-hidden rounded-[26px] border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-sm">
        <div className="border-b border-[var(--cg-border)] px-5 py-3.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
            Preferences &amp; Account
          </h2>
        </div>

        <div className="divide-y divide-[var(--cg-border)]">
          {/* 1. Career Track */}
          <button
            type="button"
            onClick={() => setActiveView("career-track")}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[var(--cg-surface-muted)]/60"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#B8F2D0]/60 text-[#007B56]">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--cg-navy)]">
                  Career Track
                </p>
                <p className="truncate text-xs text-[var(--cg-text-muted)]">
                  {careerLabel} • {track?.overview.overallCompletionPercent ?? 0}% complete
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
          </button>

          {/* 2. Edit Academic Profile */}
          <button
            type="button"
            onClick={() => setActiveView("edit-profile")}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[var(--cg-surface-muted)]/60"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <UserPen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--cg-navy)]">
                  Edit Academic Profile
                </p>
                <p className="truncate text-xs text-[var(--cg-text-muted)]">
                  {profile
                    ? `Year ${profile.yearOfStudy}, Sem ${profile.semester}${profile.graduationYear ? ` • Class of ${profile.graduationYear}` : ""}`
                    : "Update college, branch, skills & interests"}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
          </button>

          {/* 3. Study Reminders & Pace */}
          <button
            type="button"
            onClick={() => setActiveView("reminders")}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[var(--cg-surface-muted)]/60"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--cg-navy)]">
                  Study Reminders &amp; Pace
                </p>
                <p className="truncate text-xs text-[var(--cg-text-muted)]">
                  {paceLabel} pace •{" "}
                  {preferences?.remindersEnabled
                    ? `Reminders at ${preferences.preferredStudyTime}`
                    : "Reminders paused"}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
          </button>

          {/* 4. Sign Out */}
          <button
            type="button"
            onClick={() => setSignOutOpen(true)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[var(--cg-surface-muted)]/60"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-[var(--cg-navy)]">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--cg-navy)]">
                  Sign Out
                </p>
                <p className="truncate text-xs text-[var(--cg-text-muted)]">
                  End your active CampusGrow session
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
          </button>

          {/* 5. Delete Account */}
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setConfirmEmail("");
              setConfirmPhrase("");
              setDeleteOpen(true);
            }}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-red-50/60"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-[var(--cg-danger)]">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--cg-danger)]">
                  Delete Account
                </p>
                <p className="truncate text-xs text-[var(--cg-text-muted)]">
                  Permanently remove account and learning records
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-danger)]" />
          </button>
        </div>
      </section>

      {/* Sign Out Confirmation Modal */}
      {signOutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-sm rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-xl">
            <h2
              id="signout-title"
              className="text-base font-extrabold text-[var(--cg-navy)]"
            >
              Sign out of CampusGrow?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--cg-text-muted)]">
              Your learning progress and career roadmap stay saved safely in
              your account.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setSignOutOpen(false)}
                className="flex-1 rounded-2xl border border-[var(--cg-border)] px-4 py-2.5 text-xs font-bold text-[var(--cg-text)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleConfirmSignOut()}
                className="flex-1 rounded-2xl bg-[#101C35] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Account Deletion Modal */}
      {deleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onSubmit={(e) => void handleDeleteAccount(e)}
            className="w-full max-w-sm space-y-3.5 rounded-[24px] border border-red-200 bg-[var(--cg-surface)] p-5 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-[var(--cg-danger)]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="delete-title"
                  className="text-base font-extrabold text-[var(--cg-danger)]"
                >
                  Delete Account Permanently
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cg-text-muted)]">
                  This permanently deletes your profile, career roadmaps,
                  completed lessons, quizzes, projects, and AI Mentor chats.
                  This cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <StatusBanner
                variant="error"
                title="Verification failed"
                description={deleteError}
              />
            )}

            <label className="block text-xs font-semibold text-[var(--cg-text)]">
              Confirm your email ({account?.email})
              <input
                type="email"
                required
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder={account?.email ?? "student@college.edu"}
                className="mt-1 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs text-[var(--cg-text)]"
              />
            </label>

            <label className="block text-xs font-semibold text-[var(--cg-text)]">
              Type <span className="font-mono font-bold">DELETE</span> to confirm
              <input
                type="text"
                required
                value={confirmPhrase}
                onChange={(e) => setConfirmPhrase(e.target.value)}
                placeholder="DELETE"
                className="mt-1 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs font-mono text-[var(--cg-text)]"
              />
            </label>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
                className="flex-1 rounded-2xl border border-[var(--cg-border)] px-4 py-2.5 text-xs font-bold text-[var(--cg-text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="flex-1 rounded-2xl bg-[var(--cg-danger)] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

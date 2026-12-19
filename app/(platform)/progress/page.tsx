"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

interface ProgressSummaryResponse {
  completedLessons: number;
  totalLessons: number;
  overallProgressPercent: number;
  passedQuizzes: number;
  totalQuizAttempts: number;
  totalMinutesLast7Days: number;
  weeklySeries: Array<{ date: string; label: string; minutes: number }>;
  roadmap: {
    id: string;
    title: string;
    roleTitle: string;
    roleSlug: string;
    items: Array<{
      id: string;
      stage: string;
      rationale: string;
      itemType: string;
    }>;
  } | null;
  recentActivity: Array<{
    id: string;
    activityType: string;
    title: string;
    href: string;
    durationMinutes: number;
    createdAt: string;
  }>;
}

interface DashboardMini {
  stats: {
    cgPoints: number;
    streakDays: number;
  };
}

export default function TrackProgressPage() {
  const [summary, setSummary] = useState<ProgressSummaryResponse | null>(null);
  const [dashStats, setDashStats] = useState<DashboardMini["stats"]>({
    cgPoints: 0,
    streakDays: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<ProgressSummaryResponse>("/api/progress/summary"),
      apiFetch<DashboardMini>("/api/dashboard").catch(() => null),
    ])
      .then(([sumRes, dashRes]) => {
        if (!active) return;
        setSummary(sumRes);
        if (dashRes?.stats) setDashStats(dashRes.stats);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load progress summary.",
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

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading Track Progress..." />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner
          variant="error"
          title="Progress unavailable"
          description={error ?? "Could not load progress."}
        />
      </div>
    );
  }

  const maxMinutes = Math.max(
    ...summary.weeklySeries.map((d) => d.minutes),
    30,
  );
  const hours7d = (summary.totalMinutesLast7Days / 60).toFixed(1);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to Home Dashboard"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="font-headline text-lg font-bold text-[var(--cg-text)]">
            Track Progress
          </h1>
          <p className="font-body text-xs text-[var(--cg-text-muted)]">
            {dashStats.streakDays}d Streak · {summary.completedLessons} of{" "}
            {summary.totalLessons} lessons complete
          </p>
        </div>
      </div>

      {/* Overall Progress Hero Card */}
      <section aria-label="Overall Progress">
        <article className="flex flex-col gap-4 rounded-[24px] bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="font-label text-[11px] font-semibold uppercase tracking-wider text-[var(--cg-hero-accent)]">
                Roadmap Completion
              </span>
              <h2 className="mt-0.5 font-headline text-xl font-bold">
                {summary.roadmap?.roleTitle ?? "No Roadmap Active"}
              </h2>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-[var(--cg-emerald-accent)]">
              <span className="font-headline text-base font-bold tabular-nums">
                {summary.overallProgressPercent}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/10 p-3 text-center">
            <div>
              <span className="font-headline block text-lg font-bold tabular-nums">
                {summary.completedLessons}
              </span>
              <span className="font-label text-[11px] text-[var(--cg-hero-muted)]">
                Completed
              </span>
            </div>
            <div className="border-x border-white/15">
              <span className="font-headline block text-lg font-bold tabular-nums text-[var(--cg-hero-accent)]">
                {dashStats.cgPoints.toLocaleString()}
              </span>
              <span className="font-label text-[11px] text-[var(--cg-hero-muted)]">
                CG Points
              </span>
            </div>
            <div>
              <span className="font-headline block text-lg font-bold tabular-nums">
                {dashStats.streakDays}d
              </span>
              <span className="font-label text-[11px] text-[var(--cg-hero-muted)]">
                Streak
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Weekly Study Time */}
      <section aria-label="Weekly Study Time" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
            Weekly Study Time
          </h2>
          <span className="font-label text-xs font-semibold tabular-nums text-[var(--cg-primary)]">
            {hours7d} hrs (7d)
          </span>
        </div>

        <article className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-4 shadow-sm">
          <div className="grid h-28 grid-cols-7 items-end gap-2 pt-2">
            {summary.weeklySeries.map((day) => {
              const heightPct =
                day.minutes === 0
                  ? 8
                  : Math.max(18, Math.round((day.minutes / maxMinutes) * 100));
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.minutes} mins`}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-md ${
                      day.minutes > 0
                        ? "bg-[var(--cg-emerald-accent)]"
                        : "bg-[var(--cg-progress-track)]"
                    }`}
                  />
                  <span className="font-label text-[11px] font-semibold text-[var(--cg-text-muted)]">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* Recent Learning Activity / Milestones */}
      <section aria-label="Recent Activity" className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
          Recent Activity & Milestones
        </h2>
        {summary.recentActivity.length === 0 ? (
          <StatusBanner
            variant="empty"
            title="No activity logged yet"
            description="Complete a lesson or assessment to track your study log here."
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {summary.recentActivity.map((act) => (
              <Link
                key={act.id}
                href={act.href}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 shadow-xs hover:border-[var(--cg-emerald-accent)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-[var(--cg-emerald-accent)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-title truncate text-sm font-semibold text-[var(--cg-text)]">
                      {act.title}
                    </h3>
                    <p className="font-body truncate text-xs capitalize text-[var(--cg-text-muted)]">
                      {act.activityType.replace(/_/g, " ")}
                    </p>
                  </div>
                </div>
                {act.durationMinutes > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-on-mint)]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {act.durationMinutes}m
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronRight,
  Code2,
  Compass,
  Flame,
  Play,
  PlayCircle,
  Terminal,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import {
  MentorRobotThumbsUp,
  MentorRobotWave,
} from "@/features/dashboard/mentor-robot";
import { apiFetch } from "@/lib/api-client";

interface DashboardResponse {
  account?: {
    name: string;
    email: string;
  };
  profile: {
    fullName: string;
    branch: string;
    college: string;
    yearOfStudy: number;
    semester: number;
    onboardingStep: string;
  } | null;
  roadmap: {
    id: string;
    title: string;
    roleSlug: string;
    roleTitle: string;
  } | null;
  stats: {
    overallProgressPercent: number;
    coursesCount: number;
    cgPoints: number;
    streakDays: number;
    completedLessons: number;
    inProgressLessons: number;
    assessmentAttemptsCount: number;
  };
  nextUp: {
    lessonId: string;
    title: string;
  } | null;
  recommendedCourse: {
    id: string;
    slug: string;
    title: string;
    description: string;
    difficulty: string;
    estimatedMinutes?: number;
  } | null;
  recommendedAssessment: {
    id: string;
    title: string;
    kind: string;
    passingScore: number;
    timeLimitSeconds: number | null;
  } | null;
}

const exploreShortcuts = [
  {
    href: "/careers",
    label: "Explore Careers",
    icon: Compass,
  },
  {
    href: "/curriculum",
    label: "Learning Hub",
    icon: BookOpen,
  },
  {
    href: "/progress",
    label: "Track Progress",
    icon: TrendingUp,
  },
] as const;

function deriveRoadmapLevel(pct: number): { level: number; label: string } {
  if (pct >= 80) return { level: 5, label: "Mastery" };
  if (pct >= 60) return { level: 4, label: "Professional" };
  if (pct >= 40) return { level: 3, label: "Advanced" };
  if (pct >= 20) return { level: 2, label: "Core Tech" };
  return { level: 1, label: "Foundations" };
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<DashboardResponse>("/api/dashboard")
      .then((res) => {
        if (!active) return;
        if (!res.profile || res.profile.onboardingStep !== "completed") {
          router.replace("/onboarding");
          return;
        }
        setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load dashboard.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading your dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner
          variant="error"
          title="Dashboard unavailable"
          description={error}
          action={
            <Link
              href="/sign-in"
              className="inline-block rounded-full bg-[var(--cg-primary)] px-4 py-2 text-xs font-semibold text-[var(--cg-on-primary)]"
            >
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const displayName =
    data?.profile?.fullName?.trim().split(/\s+/)[0] ??
    data?.account?.name?.trim().split(/\s+/)[0] ??
    "Student";

  const pct = data?.stats.overallProgressPercent ?? 0;
  const ringRadius = 33;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (pct / 100) * ringCircumference;
  const levelInfo = deriveRoadmapLevel(pct);

  const continueHref = data?.nextUp
    ? `/lessons/${data.nextUp.lessonId}`
    : data?.roadmap
      ? "/curriculum"
      : "/careers";
  const nextUpTitle =
    data?.nextUp?.title ??
    data?.recommendedCourse?.title ??
    "Explore Curriculum";

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      {/* 1. Welcome Banner Card */}
      <section aria-label="Welcome Banner">
        <article className="relative flex min-h-[136px] items-center justify-between overflow-hidden rounded-[24px] border border-[var(--cg-emerald-accent)]/25 bg-gradient-to-r from-[var(--cg-mint-glow)]/90 via-[var(--cg-surface-muted)]/85 to-[var(--cg-emerald-accent)]/25 p-4 shadow-md sm:p-5">
          <div className="relative z-10 flex max-w-[60%] flex-col gap-1">
            <h1 className="font-display text-[25px] font-extrabold leading-[1.18] tracking-[-0.5px] text-[var(--cg-text)] sm:text-[28px]">
              Welcome back,{" "}
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                {displayName}! <span aria-hidden="true">👋</span>
              </span>
            </h1>
            <p className="font-body text-sm text-[var(--cg-text-muted)]">
              Keep learning. Keep growing.
            </p>
          </div>

          <div className="pointer-events-none -my-3 -mr-3 shrink-0 select-none sm:-my-4 sm:-mr-4">
            <MentorRobotThumbsUp className="h-36 w-36 sm:h-40 sm:w-40" />
          </div>
        </article>
      </section>

      {/* 2. Your Learning Journey (Hero Card) */}
      <section aria-label="Your Learning Journey">
        <article className="relative flex flex-col gap-4 overflow-hidden rounded-[24px] border border-[var(--cg-border)]/40 bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
          {/* Top Row: Roadmap & Level + Progress Ring */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-label text-[11px] font-semibold uppercase tracking-[0.6px] text-[var(--cg-hero-accent)]">
                Current Career Roadmap
              </span>
              <h2 className="font-headline text-xl font-bold leading-snug tracking-[-0.2px] text-[var(--cg-hero-text)]">
                {data?.roadmap?.roleTitle ?? "Choose a Career Path"}
              </h2>
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-label text-xs font-semibold text-[var(--cg-hero-accent)]">
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {data?.roadmap
                    ? `Level ${levelInfo.level} · ${levelInfo.label}`
                    : `${data?.stats.coursesCount ?? 0} Courses Available`}
                </span>
              </div>
            </div>

            {/* Overall Progress Ring */}
            <div className="flex shrink-0 flex-col items-center gap-1">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <svg
                  className="h-20 w-20 -rotate-90"
                  viewBox="0 0 80 80"
                  aria-hidden="true"
                >
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--cg-emerald-accent)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="font-headline absolute text-lg font-bold tabular-nums text-[var(--cg-hero-text)]">
                  {pct}%
                </span>
              </div>
              <span className="font-label text-[11px] font-semibold text-[var(--cg-hero-muted)]">
                Overall
              </span>
            </div>
          </div>

          {/* Progress Metrics Row */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex items-center gap-1 text-[var(--cg-hero-accent)]">
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                <span className="font-headline text-base font-bold tabular-nums text-[var(--cg-hero-text)]">
                  {data?.stats.completedLessons ?? 0}
                </span>
              </div>
              <span className="font-body text-[11px] text-[var(--cg-hero-muted)]">
                Completed
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 border-x border-white/15 px-1 text-center">
              <div className="flex items-center gap-1 text-[var(--cg-hero-accent)]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span className="font-headline text-base font-bold tabular-nums text-[var(--cg-hero-text)]">
                  {(data?.stats.cgPoints ?? 0).toLocaleString()}
                </span>
              </div>
              <span className="font-body text-[11px] text-[var(--cg-hero-muted)]">
                CG Points
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex items-center gap-1 text-[var(--cg-hero-accent)]">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span className="font-headline text-base font-bold tabular-nums text-[var(--cg-hero-text)]">
                  {data?.stats.streakDays ?? 0}d
                </span>
              </div>
              <span className="font-body text-[11px] text-[var(--cg-hero-muted)]">
                Streak
              </span>
            </div>
          </div>

          {/* Primary CTA Footer */}
          <footer className="flex items-center justify-between gap-3 pt-0.5">
            <div className="flex min-w-0 flex-col">
              <span className="font-body text-xs text-[var(--cg-hero-muted)]">
                Next up
              </span>
              <span className="font-label truncate text-xs font-semibold text-[var(--cg-hero-text)]">
                {nextUpTitle}
              </span>
            </div>
            <Link
              href={continueHref}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--cg-mint-glow)] px-4 py-2.5 font-label text-sm font-semibold text-[var(--cg-on-mint)] shadow-sm transition-transform duration-150 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Continue Learning</span>
            </Link>
          </footer>
        </article>
      </section>

      {/* 3. Explore CampusGrow (3 Shortcut Cards) */}
      <section aria-label="Explore CampusGrow" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold tracking-[-0.15px] text-[var(--cg-text)]">
            Explore CampusGrow
          </h2>
        </div>

        <div className="grid grid-cols-3 items-stretch gap-3">
          {exploreShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex h-full flex-col items-center justify-between gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 text-center shadow-xs transition-all duration-150 hover:border-[var(--cg-emerald-accent)] active:scale-[0.98]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-label text-xs font-semibold leading-snug text-[var(--cg-text)]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Talk to Your AI Mentor Card */}
      <section aria-label="AI Mentor">
        <article className="relative flex min-h-[160px] items-center justify-between overflow-hidden rounded-[24px] border border-[var(--cg-emerald-accent)]/25 bg-gradient-to-r from-[var(--cg-mint-glow)]/90 via-[var(--cg-surface-muted)]/85 to-[var(--cg-emerald-accent)]/25 p-4 shadow-md sm:p-5">
          <div className="relative z-10 flex max-w-[56%] flex-col gap-1.5">
            <h2 className="font-headline text-xl font-bold leading-tight tracking-[-0.2px] text-[var(--cg-text)]">
              Talk to Your AI Mentor
            </h2>
            <p className="font-body text-xs leading-relaxed text-[var(--cg-text-muted)]">
              Get career guidance, skill suggestions and more!
            </p>
            <div className="pt-1.5">
              <Link
                href="/mentor"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-cta-dark-bg)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)] shadow-sm transition-transform duration-150 active:scale-[0.98]"
              >
                <span>Chat Now</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="pointer-events-none -my-3 -mr-3 shrink-0 select-none sm:-my-4 sm:-mr-4">
            <MentorRobotWave className="h-40 w-40 sm:h-44 sm:w-44" />
          </div>
        </article>
      </section>

      {/* 5. Recommended for You */}
      <section aria-label="Recommended for You" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold tracking-[-0.15px] text-[var(--cg-text)]">
            Recommended for You
          </h2>
          <Link
            href="/curriculum"
            className="font-label text-xs font-semibold text-[var(--cg-primary)] hover:underline"
          >
            See All
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          {data?.recommendedCourse ? (
            <Link
              href="/curriculum"
              className="flex items-center gap-3.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 shadow-xs transition-all duration-150 hover:border-[var(--cg-emerald-accent)] active:scale-[0.98]"
            >
              <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-[var(--cg-code-background)] text-[var(--cg-accent)]">
                <Code2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="self-start rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
                  {data.recommendedCourse.difficulty}
                </span>
                <h3 className="font-title line-clamp-2 text-sm font-semibold leading-snug text-[var(--cg-text)]">
                  {data.recommendedCourse.title}
                </h3>
                <p className="font-body line-clamp-1 text-xs text-[var(--cg-text-muted)]">
                  {data.recommendedCourse.estimatedMinutes
                    ? `${Math.floor(data.recommendedCourse.estimatedMinutes / 60) > 0 ? `${Math.floor(data.recommendedCourse.estimatedMinutes / 60)}h ` : ""}${data.recommendedCourse.estimatedMinutes % 60}m · `
                    : ""}
                  {data.recommendedCourse.description}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <StatusBanner
              variant="empty"
              title="No courses loaded yet"
              description="Select a career path in Explore Careers to populate your recommended courses."
              action={
                <Link
                  href="/careers"
                  className="inline-block rounded-full bg-[var(--cg-primary)] px-4 py-2 text-xs font-semibold text-[var(--cg-on-primary)]"
                >
                  Explore Careers
                </Link>
              }
            />
          )}

          {data?.recommendedAssessment && (
            <Link
              href="/studio?tab=assessments"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 shadow-xs transition-all duration-150 hover:border-[var(--cg-emerald-accent)] active:scale-[0.98]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--cg-surface-muted)] text-[var(--cg-text)]">
                  <Terminal className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h3 className="font-title truncate text-sm font-semibold text-[var(--cg-text)]">
                    {data.recommendedAssessment.title}
                  </h3>
                  <p className="font-body truncate text-xs capitalize text-[var(--cg-text-muted)]">
                    {data.recommendedAssessment.kind} assessment · Pass{" "}
                    {data.recommendedAssessment.passingScore}%
                  </p>
                </div>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--cg-text-muted)]"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

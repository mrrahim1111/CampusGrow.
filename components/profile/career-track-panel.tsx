"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Compass,
  FolderGit2,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";
import type { CareerTrackPayload } from "./types";

interface CareerTrackPanelProps {
  track: CareerTrackPayload | null;
  loading: boolean;
  error: string | null;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}

const statusMeta = {
  completed: {
    label: "Completed",
    badge:
      "border-[#00A878]/30 bg-[#00A878]/12 text-[#007B56]",
    dot: "bg-[#00A878]",
  },
  in_progress: {
    label: "In Progress",
    badge:
      "border-amber-500/30 bg-amber-500/12 text-amber-800",
    dot: "bg-amber-500",
  },
  upcoming: {
    label: "Upcoming",
    badge:
      "border-sky-500/30 bg-sky-500/10 text-sky-800",
    dot: "bg-sky-500",
  },
  locked: {
    label: "Locked",
    badge:
      "border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]",
    dot: "bg-slate-400",
  },
} as const;

export function CareerTrackPanel({
  track,
  loading,
  error,
  onBack,
  onRefresh,
}: CareerTrackPanelProps) {
  const [changingGoal, setChangingGoal] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    track?.careerGoal?.slug ?? "",
  );
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switchMessage, setSwitchMessage] = useState<string | null>(null);
  const [expandedStage, setExpandedStage] = useState<number | null>(1);

  async function handleSelectCareerGoal(slug: string) {
    if (!slug) return;
    setSwitching(true);
    setSwitchError(null);
    setSwitchMessage(null);
    try {
      const res = await apiFetch<{ role: { title: string; slug: string } }>(
        "/api/roles/select",
        {
          method: "POST",
          body: JSON.stringify({ roleSlug: slug, selectionSource: "direct" }),
        },
      );
      setSwitchMessage(`Career goal updated to ${res.role.title}.`);
      setChangingGoal(false);
      await onRefresh();
    } catch (err) {
      setSwitchError(
        err instanceof Error ? err.message : "Could not update career goal.",
      );
    } finally {
      setSwitching(false);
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
          Career Track
        </h1>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={loading}
          aria-label="Refresh career track"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)] transition hover:text-[var(--cg-text)] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {error && (
        <StatusBanner variant="error" title="Could not load Career Track" description={error} />
      )}
      {switchError && (
        <StatusBanner variant="error" title="Goal update failed" description={switchError} />
      )}
      {switchMessage && (
        <StatusBanner variant="success" title="Track updated" description={switchMessage} />
      )}

      {loading && !track ? (
        <StatusBanner
          variant="loading"
          title="Building your personalized Career Track..."
          description="Syncing your courses, lessons, skills, quizzes, and projects."
        />
      ) : track ? (
        <>
          {/* Career Goal Header Card */}
          <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F2D0]/60 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#007B56]">
                  <Target className="h-3 w-3" aria-hidden="true" />
                  Career Goal
                </div>
                <h2 className="mt-2 text-lg font-extrabold text-[var(--cg-navy)]">
                  {track.careerGoal
                    ? track.careerGoal.title
                    : "No Career Goal Selected"}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cg-text-muted)]">
                  {track.careerGoal
                    ? `${track.careerGoal.domainName ?? track.careerGoal.family} • ${track.careerGoal.difficulty} • ~${track.careerGoal.estimatedWeeks} weeks`
                    : "Select your target engineering role to unlock a tailored learning journey."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug(track.careerGoal?.slug ?? "");
                  setChangingGoal((v) => !v);
                }}
                className="shrink-0 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--cg-navy)] transition hover:border-[#00A878]"
              >
                {track.careerGoal ? "Change Goal" : "Select Goal"}
              </button>
            </div>

            {changingGoal && (
              <div className="mt-4 space-y-2.5 border-t border-[var(--cg-border)] pt-3">
                <label className="block text-xs font-semibold text-[var(--cg-text)]">
                  Choose target career path
                  <select
                    value={selectedSlug}
                    onChange={(e) => setSelectedSlug(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs font-medium text-[var(--cg-text)]"
                  >
                    <option value="">Select a career goal...</option>
                    {track.availableRoles.map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {r.title} ({r.family})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!selectedSlug || switching}
                    onClick={() => void handleSelectCareerGoal(selectedSlug)}
                    className="rounded-xl bg-[#00A878] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#008C63] disabled:opacity-50"
                  >
                    {switching ? "Updating..." : "Save Career Goal"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChangingGoal(false)}
                    className="rounded-xl border border-[var(--cg-border)] px-3 py-2 text-xs font-semibold text-[var(--cg-text-muted)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Prominent Continue My Journey Card */}
          <section className="rounded-[24px] bg-[#101C35] p-5 text-white shadow-md">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#B8F2D0]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Next Step In Your Journey
            </div>
            <h3 className="mt-1.5 text-base font-bold leading-snug">
              {track.continueJourney.title}
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              {track.continueJourney.subtitle}
            </p>
            <div className="mt-4">
              <Link
                href={track.continueJourney.href}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00A878] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#00946A]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {track.continueJourney.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Journey Overview Metrics */}
          <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--cg-navy)]">
                Student Journey Overview
              </h3>
              <span className="rounded-full bg-[#B8F2D0]/60 px-2.5 py-0.5 text-xs font-extrabold text-[#007B56]">
                {track.overview.overallCompletionPercent}% Complete
              </span>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--cg-surface-muted)]">
              <div
                className="h-full rounded-full bg-[#00A878] transition-all duration-300"
                style={{ width: `${track.overview.overallCompletionPercent}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/60 p-3">
                <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
                  Current Level
                </p>
                <p className="mt-0.5 font-bold text-[var(--cg-navy)]">
                  {track.overview.currentLearningLevel}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/60 p-3">
                <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
                  Academic Status
                </p>
                <p className="mt-0.5 font-bold text-[var(--cg-navy)]">
                  {track.overview.academicYear
                    ? `Year ${track.overview.academicYear}${track.overview.graduationYear ? ` • '${String(track.overview.graduationYear).slice(-2)}` : ""}`
                    : "Not set"}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/60 p-3">
                <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
                  Courses &amp; Lessons
                </p>
                <p className="mt-0.5 font-bold text-[var(--cg-navy)]">
                  {track.overview.coursesCompleted}/{track.overview.totalCourses}{" "}
                  courses • {track.overview.lessonsCompleted}/
                  {track.overview.totalLessons} lessons
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/60 p-3">
                <p className="text-[11px] font-medium text-[var(--cg-text-muted)]">
                  Quizzes &amp; Projects
                </p>
                <p className="mt-0.5 font-bold text-[var(--cg-navy)]">
                  {track.overview.quizzesPassed} passed
                  {track.overview.averageQuizScore !== null
                    ? ` (${track.overview.averageQuizScore}%)`
                    : ""}{" "}
                  • {track.overview.projectsCompleted} projects
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/40 p-3 text-xs">
              <p className="font-semibold text-[var(--cg-navy)]">
                Active Stage: {track.overview.currentLearningStage}
              </p>
              <p className="mt-0.5 text-[var(--cg-text-muted)]">
                Exercises completed: {track.overview.exercisesCompleted} •
                Coding challenges solved: {track.overview.challengesSolved}
              </p>
            </div>
          </section>

          {/* Skills Acquired vs Remaining */}
          <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[var(--cg-navy)]">
              Skills Mastery
            </h3>
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#007B56]">
                  Acquired ({track.overview.skillsAcquired.length})
                </p>
                {track.overview.skillsAcquired.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {track.overview.skillsAcquired.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 rounded-full bg-[#B8F2D0]/65 px-2.5 py-1 text-[11px] font-semibold text-[#006B4C]"
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
                    Complete lessons, quizzes, or add skills in Academic Profile to build your verified skillset.
                  </p>
                )}
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                  Remaining ({track.overview.skillsRemaining.length})
                </p>
                {track.overview.skillsRemaining.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {track.overview.skillsRemaining.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--cg-text)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
                    {track.hasCareerGoal
                      ? "All tracked role skills covered!"
                      : "Select a career goal to view target role skills."}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Personalized Learning Roadmap Stages */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[var(--cg-navy)]">
                Personalized Learning Roadmap
              </h3>
              <Link
                href="/curriculum"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00A878]"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Learning Hub
              </Link>
            </div>

            {track.stages.length === 0 ? (
              <StatusBanner
                variant="empty"
                title="Roadmap stages will appear here"
                description="Choose a career track above to populate your 5-stage curriculum roadmap."
              />
            ) : (
              track.stages.map((stage) => {
                const meta = statusMeta[stage.status];
                const isOpen = expandedStage === stage.levelNumber;

                return (
                  <div
                    key={stage.levelNumber}
                    className="overflow-hidden rounded-[22px] border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedStage(isOpen ? null : stage.levelNumber)
                      }
                      className="flex w-full items-start justify-between gap-3 p-4 text-left transition hover:bg-[var(--cg-surface-muted)]/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                            Stage {stage.levelNumber}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                          >
                            {stage.status === "locked" ? (
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
                              />
                            )}
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-bold text-[#007B56]">
                            {stage.completionPercent}%
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-[var(--cg-navy)]">
                          {stage.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--cg-text-muted)]">
                          {stage.description}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
                      ) : (
                        <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="space-y-3 border-t border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/35 p-4 text-xs">
                        <div className="flex flex-wrap gap-2 text-[11px] text-[var(--cg-text-muted)]">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-[var(--cg-navy)]">
                            <BookOpen className="h-3 w-3 text-[#00A878]" />
                            {stage.completedLessons}/{stage.totalLessons} lessons
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-[var(--cg-navy)]">
                            <Award className="h-3 w-3 text-[#00A878]" />
                            {stage.quizzesPassed}/{stage.totalQuizzes} quizzes
                          </span>
                          {stage.totalExercises > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-[var(--cg-navy)]">
                              <Code2 className="h-3 w-3 text-[#00A878]" />
                              {stage.exercisesCompleted}/{stage.totalExercises}{" "}
                              exercises
                            </span>
                          )}
                        </div>

                        {stage.topics.length > 0 && (
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                              Key Topics
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {stage.topics.map((topic) => (
                                <span
                                  key={topic}
                                  className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--cg-text)]"
                                >
                                  {topic}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {stage.courses.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                              Courses &amp; Lessons
                            </p>
                            {stage.courses.map((course) => (
                              <div
                                key={course.id}
                                className="rounded-2xl border border-[var(--cg-border)] bg-white p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <Link
                                    href={course.href}
                                    className="font-bold text-[var(--cg-navy)] hover:text-[#00A878]"
                                  >
                                    {course.title}
                                  </Link>
                                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--cg-text-muted)]">
                                    <Clock className="h-3 w-3" />
                                    {course.completedLessons}/
                                    {course.totalLessons}
                                  </span>
                                </div>
                                {course.lessons.length > 0 && (
                                  <ul className="mt-2 space-y-1.5">
                                    {course.lessons.map((lesson) => (
                                      <li key={lesson.id}>
                                        <Link
                                          href={lesson.href}
                                          className="flex items-center justify-between gap-2 rounded-xl bg-[var(--cg-surface-muted)]/60 px-2.5 py-1.5 text-[11px] font-medium text-[var(--cg-text)] transition hover:bg-[#B8F2D0]/35"
                                        >
                                          <span className="flex items-center gap-1.5 truncate">
                                            <CheckCircle2
                                              className={`h-3.5 w-3.5 shrink-0 ${
                                                lesson.completed
                                                  ? "text-[#00A878]"
                                                  : "text-slate-300"
                                              }`}
                                            />
                                            <span className="truncate">
                                              {lesson.title}
                                            </span>
                                          </span>
                                          <span className="shrink-0 font-semibold text-[#00A878]">
                                            {lesson.completed ? "Review" : "Open"}
                                          </span>
                                        </Link>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {stage.projects.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                              Stage Projects
                            </p>
                            {stage.projects.map((proj) => (
                              <Link
                                key={proj.id}
                                href={proj.href}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] bg-white p-2.5"
                              >
                                <span className="flex items-center gap-2 font-semibold text-[var(--cg-navy)]">
                                  <FolderGit2 className="h-3.5 w-3.5 text-[#00A878]" />
                                  {proj.title}
                                </span>
                                <span className="text-[11px] font-bold text-[#00A878]">
                                  {proj.completed ? "Submitted" : "Build"}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

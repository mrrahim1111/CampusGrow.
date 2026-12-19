"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  Play,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

interface CareerDetailPayload {
  role: {
    id: string;
    slug: string;
    title: string;
    family: string;
    subcategory?: string;
    aliasesJson?: string[] | null;
    specializationsJson?: string[] | null;
    sourceReferencesJson?: string[] | null;
    summary: string;
    dayToDay: string;
    overview: string;
    difficulty: string;
    estimatedWeeks: number;
    languagesJson: string[] | null;
    frameworksJson: string[] | null;
    toolsJson: string[] | null;
    softSkillsJson: string[] | null;
    mathRequirementsJson: string[] | null;
    csPrerequisitesJson: string[] | null;
    industryApplicationsJson: string[] | null;
    careerProgressionJson: string[] | null;
    relatedRoleSlugsJson: string[] | null;
    skills: Array<{ slug: string; name: string; importance: string }>;
  };
  curriculum: {
    id: string;
    title: string;
    estimatedHours: number;
    levels: Array<{
      id: string;
      levelNumber: number;
      title: string;
      purpose: string;
      courses: Array<{
        id: string;
        slug: string;
        title: string;
        description: string;
        estimatedMinutes: number;
        rationale: string;
        subCourses: Array<{ id: string; title: string }>;
        modules: Array<{
          id: string;
          title: string;
          lessons: Array<{ id: string; title: string }>;
        }>;
      }>;
    }>;
    coverage: {
      totalLevels: number;
      totalCourses: number;
      uncoveredSkillSlugs: string[];
    };
  } | null;
  projects: Array<{
    id: string;
    title: string;
    difficulty: string;
    problemStatement: string;
  }>;
}

export default function CareerProfileDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [data, setData] = useState<CareerDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [openLevels, setOpenLevels] = useState<Record<number, boolean>>({
    1: true,
    2: true,
  });

  useEffect(() => {
    let active = true;
    apiFetch<CareerDetailPayload>(`/api/careers/${params.slug}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load career profile.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  async function handleStartLearning() {
    if (!data) return;
    setStarting(true);
    try {
      await apiFetch("/api/roles/select", {
        method: "POST",
        body: JSON.stringify({
          roleSlug: data.role.slug,
          selectionSource: "direct",
        }),
      });
      router.push("/curriculum");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start path.");
      setStarting(false);
    }
  }

  async function handleBookmark() {
    if (!data) return;
    await apiFetch("/api/bookmarks", {
      method: "POST",
      body: JSON.stringify({
        targetType: "role",
        targetId: data.role.slug,
        title: data.role.title,
        href: `/careers/${data.role.slug}`,
      }),
    });
    setBookmarked(true);
  }

  if (loading) {
    return <StatusBanner variant="loading" title="Loading career profile..." />;
  }

  if (error || !data) {
    return (
      <StatusBanner
        variant="error"
        title="Career profile unavailable"
        description={error ?? "Role not found."}
      />
    );
  }

  const { role, curriculum, projects } = data;

  return (
    <div className="space-y-8">
      <Link
        href="/careers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--cg-primary)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Career Explorer
      </Link>

      <section className="rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
              {role.family} · {role.difficulty} · ~{role.estimatedWeeks} weeks
            </span>
            <h1 className="mt-1 text-2xl font-semibold md:text-3xl">
              {role.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--cg-text-muted)]">
              {role.overview || role.summary}
            </p>
            {((role.aliasesJson?.length ?? 0) > 0 ||
              (role.specializationsJson?.length ?? 0) > 0) && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--cg-text-muted)]">
                {(role.aliasesJson?.length ?? 0) > 0 && (
                  <span>
                    <strong>Also known as:</strong> {role.aliasesJson!.join(", ")}
                  </span>
                )}
                {(role.specializationsJson?.length ?? 0) > 0 && (
                  <span>
                    · <strong>Specializations:</strong>{" "}
                    {role.specializationsJson!.join(", ")}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleBookmark}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cg-border)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--cg-surface-muted)]"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {bookmarked ? "Saved" : "Bookmark"}
            </button>
            <button
              type="button"
              disabled={starting}
              onClick={handleStartLearning}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--cg-primary)] px-5 py-2.5 text-sm font-medium text-[var(--cg-on-primary)] hover:bg-[var(--cg-primary-hover)] disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {starting ? "Creating Learning Path..." : "Start Learning"}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-[var(--cg-border)] pt-6 md:grid-cols-3">
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              What Professionals Do
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--cg-text-muted)]">
              {role.dayToDay}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              Languages, Frameworks & Tools
            </h2>
            <p className="mt-1.5 text-xs text-[var(--cg-text-muted)]">
              {[
                ...(role.languagesJson ?? []),
                ...(role.frameworksJson ?? []),
                ...(role.toolsJson ?? []),
              ].join(" · ") || "—"}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              Math & CS Prerequisites
            </h2>
            <p className="mt-1.5 text-xs text-[var(--cg-text-muted)]">
              {[
                ...(role.mathRequirementsJson ?? []),
                ...(role.csPrerequisitesJson ?? []),
              ].join(" · ") || "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              Required Skills
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {role.skills.map((s) => (
                <span
                  key={s.slug}
                  className="rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-0.5 text-xs font-medium"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              Industry Applications & Soft Skills
            </h2>
            <p className="mt-1.5 text-xs text-[var(--cg-text-muted)]">
              {[
                ...(role.industryApplicationsJson ?? []),
                ...(role.softSkillsJson ?? []),
              ].join(" · ") || "—"}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase text-[var(--cg-primary)]">
              Career Progression
            </h2>
            <p className="mt-1.5 text-xs text-[var(--cg-text-muted)]">
              {(role.careerProgressionJson ?? []).join(" → ") || "—"}
            </p>
          </div>
        </div>
      </section>

      {curriculum && (
        <section className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Layers className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
                5-Level Curriculum Preview
              </h2>
              <p className="text-xs text-[var(--cg-text-muted)]">
                {curriculum.coverage.totalCourses} reusable courses · ~
                {curriculum.estimatedHours} estimated hours
              </p>
            </div>
            {curriculum.coverage.uncoveredSkillSlugs.length > 0 && (
              <span className="rounded-full bg-[var(--cg-surface-muted)] px-3 py-1 text-xs text-[var(--cg-text-muted)]">
                Skill expansion candidates:{" "}
                {curriculum.coverage.uncoveredSkillSlugs.join(", ")}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {curriculum.levels.map((lvl) => {
              const isOpen = Boolean(openLevels[lvl.levelNumber]);
              return (
                <div
                  key={lvl.id}
                  className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenLevels((prev) => ({
                        ...prev,
                        [lvl.levelNumber]: !isOpen,
                      }))
                    }
                    className="flex w-full items-center justify-between p-4 text-left"
                  >
                    <div>
                      <p className="text-sm font-semibold">{lvl.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--cg-text-muted)]">
                        {lvl.purpose}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-[var(--cg-border)] p-4">
                      {lvl.courses.length === 0 ? (
                        <p className="text-xs text-[var(--cg-text-muted)]">
                          No courses mapped to this level yet.
                        </p>
                      ) : (
                        lvl.courses.map((course) => (
                          <div
                            key={course.id}
                            className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold">
                                {course.title}
                              </h3>
                              <span className="text-xs text-[var(--cg-text-muted)]">
                                {course.estimatedMinutes} min
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
                              {course.rationale || course.description}
                            </p>
                            {course.modules.length > 0 && (
                              <ul className="mt-3 space-y-1.5 border-t border-[var(--cg-border)] pt-2.5 text-xs">
                                {course.modules.map((m) => (
                                  <li key={m.id}>
                                    <span className="font-medium">{m.title}:</span>{" "}
                                    {m.lessons.map((l, i) => (
                                      <span key={l.id}>
                                        {i > 0 && " · "}
                                        <Link
                                          href={`/lessons/${l.id}`}
                                          className="text-[var(--cg-primary)] hover:underline"
                                        >
                                          {l.title}
                                        </Link>
                                      </span>
                                    ))}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Role Proficiency Projects</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{p.title}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-0.5 text-xs capitalize text-[var(--cg-primary)]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {p.difficulty}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--cg-text-muted)]">
                  {p.problemStatement}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

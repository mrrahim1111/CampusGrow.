"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Copy,
  Database,
  GitBranch,
  Layers,
  PlusCircle,
  Rocket,
  Search,
  Sparkles,
  Terminal,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { AmbientProjectBackdrop } from "@/components/project-hub/ambient-backdrop";
import { ProjectCreationWizard } from "@/components/project-hub/project-wizard";
import { apiFetch } from "@/lib/api-client";

type StudioTab = "hub" | "challenges" | "assessments";

interface ProjectRow {
  id: string;
  title: string;
  description: string;
  runtime: string;
  status: string;
  version?: number;
  updatedAt?: string;
  archivedAt?: string | null;
  stackJson?: {
    targetPlatform?: string;
    languages?: string[];
    frameworks?: string[];
    databases?: string[];
  } | null;
}

interface AssessmentItem {
  id: string;
  title: string;
  kind: string;
  passingScore: number;
  questions: Array<{
    id: string;
    questionType?: string;
    prompt: string;
    options: Array<{ key: string; label: string }>;
  }>;
}

interface AttemptRow {
  id: string;
  assessmentId: string;
  status: string;
  score: number | null;
}

interface ProjectTemplateRow {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  problemStatement: string;
}

interface ProjectSubmissionRow {
  id: string;
  templateId: string;
  status: string;
}

function StatusBadge({ status }: { status: string }) {
  const isPass =
    status === "running" ||
    status === "build_passed" ||
    status === "tests_passed" ||
    status === "generated";
  const isFail = status === "failed";

  return (
    <span
      role="status"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize ${
        isPass
          ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
          : isFail
            ? "bg-red-500/15 text-[var(--cg-danger)]"
            : "bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isPass
            ? "bg-[var(--cg-success)]"
            : isFail
              ? "bg-[var(--cg-danger)]"
              : "bg-[var(--cg-warning)]"
        }`}
        aria-hidden="true"
      />
      <span>{status.replace("_", " ")}</span>
    </span>
  );
}

function StudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab: StudioTab =
    tabParam === "challenges" || tabParam === "assessments" ? tabParam : "hub";

  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [wizardOpen, setWizardOpen] = useState(searchParams.get("new") === "1");
  const [quickPrompt, setQuickPrompt] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "title" | "version">("recent");
  const [showArchived, setShowArchived] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  // Projects state
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("Engineer");

  // Challenges state
  const [templates, setTemplates] = useState<ProjectTemplateRow[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionRow[]>([]);
  const [submittingChallengeId, setSubmittingChallengeId] = useState<string | null>(
    null,
  );
  const [challengeNotes, setChallengeNotes] = useState<Record<string, string>>({});
  const [challengeUrls, setChallengeUrls] = useState<Record<string, string>>({});
  const [challengeMsg, setChallengeMsg] = useState<string | null>(null);

  // Assessments state
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [assessmentsLoading, setAssessmentsLoading] = useState(true);
  const [assessmentsError, setAssessmentsError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ profile?: { fullName?: string } }>("/api/profile")
      .then((res) => {
        if (active && res.profile?.fullName) {
          setFirstName(res.profile.fullName.split(" ")[0] || "Engineer");
        }
      })
      .catch(() => {});

    apiFetch<{ projects: ProjectRow[] }>("/api/projects")
      .then((res) => {
        if (active) setProjects(res.projects);
      })
      .catch((err) => {
        if (active) {
          setProjectsError(
            err instanceof Error ? err.message : "Could not load projects.",
          );
        }
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    apiFetch<{
      templates: ProjectTemplateRow[];
      submissions: ProjectSubmissionRow[];
    }>("/api/project-templates")
      .then((res) => {
        if (!active) return;
        setTemplates(res.templates);
        setSubmissions(res.submissions);
      })
      .catch(() => {});

    apiFetch<{ assessments: AssessmentItem[]; attempts: AttemptRow[] }>(
      "/api/assessments",
    )
      .then((res) => {
        if (!active) return;
        setAssessments(res.assessments);
        setAttempts(res.attempts);
      })
      .catch((err) => {
        if (active) {
          setAssessmentsError(
            err instanceof Error ? err.message : "Could not load assessments.",
          );
        }
      })
      .finally(() => {
        if (active) setAssessmentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmitAssessment(
    assessmentId: string,
    e: React.FormEvent,
  ) {
    e.preventDefault();
    setResultMsg(null);
    setAssessmentsError(null);
    try {
      const res = await apiFetch<{
        attempt: AttemptRow;
        passed: boolean;
        correctCount: number;
        totalQuestions: number;
      }>("/api/assessments", {
        method: "POST",
        body: JSON.stringify({ assessmentId, answers }),
      });
      setAttempts((prev) => [res.attempt, ...prev]);
      setResultMsg(
        `Scored ${res.attempt.score}% (${res.correctCount}/${res.totalQuestions}) — ${
          res.passed ? "Passed" : "Needs review"
        }`,
      );
    } catch (err) {
      setAssessmentsError(
        err instanceof Error ? err.message : "Could not submit assessment.",
      );
    }
  }

  async function handleSubmitChallenge(templateId: string, e: React.FormEvent) {
    e.preventDefault();
    setChallengeMsg(null);
    setSubmittingChallengeId(templateId);
    try {
      const res = await apiFetch<{ submission: ProjectSubmissionRow }>(
        "/api/project-templates",
        {
          method: "POST",
          body: JSON.stringify({
            templateId,
            submissionUrl: challengeUrls[templateId] ?? "",
            notes: challengeNotes[templateId] ?? "",
          }),
        },
      );
      setSubmissions((prev) => [res.submission, ...prev]);
      setChallengeMsg("Project challenge submitted.");
    } catch (err) {
      setChallengeMsg(
        err instanceof Error ? err.message : "Could not submit challenge.",
      );
    } finally {
      setSubmittingChallengeId(null);
    }
  }

  async function handleDuplicateProject(projectId: string) {
    setProjectsError(null);
    setBusyProjectId(projectId);
    try {
      const res = await apiFetch<{ project: ProjectRow }>(
        `/api/projects/${projectId}/duplicate`,
        { method: "POST" },
      );
      setProjects((prev) => [res.project, ...prev]);
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : "Could not duplicate project.",
      );
    } finally {
      setBusyProjectId(null);
    }
  }

  async function handleToggleArchiveProject(p: ProjectRow) {
    setProjectsError(null);
    setBusyProjectId(p.id);
    const nextArchived = !p.archivedAt;
    try {
      const res = await apiFetch<{ project: ProjectRow }>(
        `/api/projects/${p.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ archived: nextArchived }),
        },
      );
      setProjects((prev) =>
        prev.map((row) => (row.id === p.id ? { ...row, ...res.project } : row)),
      );
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : "Could not update archive state.",
      );
    } finally {
      setBusyProjectId(null);
    }
  }

  const filteredProjects = projects
    .filter((p) => {
      const isArchived = Boolean(p.archivedAt);
      if (isArchived !== showArchived) return false;
      const matchesStatus =
        statusFilter === "all" || p.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesStatus;
      const stackText = JSON.stringify(p.stackJson ?? {}).toLowerCase();
      return (
        matchesStatus &&
        (p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.runtime.toLowerCase().includes(q) ||
          stackText.includes(q))
      );
    })
    .sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "version") return (b.version ?? 1) - (a.version ?? 1);
      const aTime = a.updatedAt ? Date.parse(a.updatedAt) : 0;
      const bTime = b.updatedAt ? Date.parse(b.updatedAt) : 0;
      return bTime - aTime;
    });

  const latestProject = projects.find((p) => !p.archivedAt) ?? projects[0] ?? null;

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col gap-5">
      <AmbientProjectBackdrop />

      {wizardOpen ? (
        <div className="relative z-10">
          <ProjectCreationWizard
            initialPrompt={quickPrompt}
            onCancel={() => {
              setWizardOpen(false);
              setQuickPrompt("");
            }}
            onCreated={(projectId) => {
              router.push(`/projects/${projectId}`);
            }}
          />
        </div>
      ) : (
        <div className="relative z-10 flex flex-col gap-5">
          {/* Top Navigation Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Studio modes"
            className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-1 shadow-xs"
          >
            {(
              [
                { id: "hub", label: "Project Hub" },
                { id: "challenges", label: `Challenges (${templates.length})` },
                { id: "assessments", label: `Assessments (${assessments.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-2 py-2 font-label text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--cg-primary)] text-[var(--cg-on-primary)] shadow-xs"
                      : "text-[var(--cg-text-muted)] hover:text-[var(--cg-text)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "hub" && (
            <div className="flex flex-col gap-6">
              {/* Screen 01: Welcome & Primary CTA */}
              <section className="flex flex-col gap-3">
                <div className="flex flex-col gap-0.5">
                  <h1 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.4px] text-[var(--cg-text)]">
                    Welcome back, {firstName}
                  </h1>
                  <p className="font-body text-sm text-[var(--cg-text-muted)]">
                    Grow Beyond the Campus. {projects.length}{" "}
                    {projects.length === 1 ? "project" : "projects"} inside Project Hub.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setQuickPrompt("");
                    setWizardOpen(true);
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cg-primary)] px-6 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm transition-transform active:scale-[0.98]"
                >
                  <PlusCircle className="h-5 w-5" aria-hidden="true" />
                  <span>Create New Project</span>
                </button>
              </section>

              {/* AI Software Architect Banner */}
              <section aria-label="AI Project Builder">
                <article className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-emerald-accent)]/25 bg-[var(--cg-hero-bg)] p-4 text-[var(--cg-hero-text)] shadow-sm">
                  <div className="flex items-center gap-1.5">
                    <Sparkles
                      className="h-4 w-4 text-[var(--cg-emerald-accent)]"
                      aria-hidden="true"
                    />
                    <span className="font-label text-xs font-semibold text-[var(--cg-hero-accent)]">
                      AI Software Architect
                    </span>
                  </div>
                  <div>
                    <h2 className="font-headline text-xl font-bold text-[var(--cg-hero-text)]">
                      Ship apps from a prompt
                    </h2>
                    <p className="mt-1 font-body text-xs text-[var(--cg-hero-muted)]">
                      Describe your idea, pick any stack, approve architecture, and edit real source files inside CampusGrow.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setWizardOpen(true);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2"
                  >
                    <Terminal
                      className="h-4 w-4 shrink-0 text-[var(--cg-emerald-accent)]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={quickPrompt}
                      onChange={(e) => setQuickPrompt(e.target.value)}
                      placeholder="Build a campus shuttle tracker with FastAPI..."
                      className="min-w-0 flex-1 bg-transparent font-body text-xs text-white placeholder:text-white/60 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Start with AI prompt"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--cg-emerald-accent)] text-[#102B24]"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </article>
              </section>

              {/* Quick Actions (4-Column Grid) */}
              <section className="flex flex-col gap-2">
                <h2 className="font-headline text-sm font-semibold text-[var(--cg-text-muted)]">
                  Quick Actions
                </h2>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (latestProject) {
                        router.push(`/projects/${latestProject.id}?tab=terminal`);
                      } else {
                        setWizardOpen(true);
                      }
                    }}
                    className="flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-2 hover:border-[var(--cg-primary)]"
                  >
                    <Terminal className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-label text-[11px] font-semibold text-[var(--cg-text)]">
                      Shell
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (latestProject) {
                        router.push(`/projects/${latestProject.id}?view=git`);
                      } else {
                        setWizardOpen(true);
                      }
                    }}
                    className="flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-2 hover:border-[var(--cg-primary)]"
                  >
                    <GitBranch className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-label text-[11px] font-semibold text-[var(--cg-text)]">
                      Git Sync
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardOpen(true)}
                    className="flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-2 hover:border-[var(--cg-primary)]"
                  >
                    <Database className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-label text-[11px] font-semibold text-[var(--cg-text)]">
                      Stacks
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (latestProject) {
                        router.push(`/projects/${latestProject.id}?view=deploy`);
                      } else {
                        setWizardOpen(true);
                      }
                    }}
                    className="flex min-h-[74px] flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-2 hover:border-[var(--cg-primary)]"
                  >
                    <Rocket className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-label text-[11px] font-semibold text-[var(--cg-text)]">
                      Deploy
                    </span>
                  </button>
                </div>
              </section>

              {/* Recent Projects */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
                    Recent Projects
                  </h2>
                  <span className="font-label text-xs font-semibold tabular-nums text-[var(--cg-primary)]">
                    {filteredProjects.length} total
                  </span>
                </div>

                {projects.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cg-text-muted)]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search projects or stack..."
                          className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--cg-text)]"
                        />
                      </div>
                      <select
                        aria-label="Filter projects by status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-2 text-xs text-[var(--cg-text)]"
                      >
                        <option value="all">All</option>
                        <option value="draft">Draft</option>
                        <option value="generated">Generated</option>
                        <option value="tests_passed">Tests Passed</option>
                        <option value="failed">Failed</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <select
                        aria-label="Sort projects"
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(e.target.value as "recent" | "title" | "version")
                        }
                        className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-1.5 text-xs text-[var(--cg-text)]"
                      >
                        <option value="recent">Sort: Recent</option>
                        <option value="title">Sort: Title A-Z</option>
                        <option value="version">Sort: Highest Version</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowArchived((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-label text-xs font-semibold ${
                          showArchived
                            ? "border-[var(--cg-primary)] bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                            : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
                        }`}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{showArchived ? "Viewing Archived" : "Show Archived"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {projectsError && (
                  <StatusBanner
                    variant="error"
                    title="Project error"
                    description={projectsError}
                  />
                )}

                {projectsLoading ? (
                  <StatusBanner variant="loading" title="Loading projects..." />
                ) : filteredProjects.length === 0 ? (
                  <article className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-4 py-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]">
                      <Code2 className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-headline text-base font-bold text-[var(--cg-text)]">
                        No projects yet
                      </h3>
                      <p className="font-body text-xs text-[var(--cg-text-muted)]">
                        Start with an AI prompt, pick a stack, or create an empty cloud project.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWizardOpen(true)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-[var(--cg-primary)] px-5 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>Start First Project</span>
                    </button>
                  </article>
                ) : (
                  <div className="flex flex-col gap-3">
                    {filteredProjects.map((p) => {
                      const tags = [
                        ...(p.stackJson?.frameworks ?? []),
                        ...(p.stackJson?.languages ?? []),
                        ...(p.stackJson?.databases ?? []),
                      ].slice(0, 4);
                      return (
                        <article
                          key={p.id}
                          className="flex flex-col gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs transition-colors hover:border-[var(--cg-primary)]"
                        >
                          <Link
                            href={`/projects/${p.id}`}
                            className="flex flex-col gap-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-headline truncate text-base font-bold text-[var(--cg-text)]">
                                  {p.title}
                                </h3>
                                <p className="font-body text-xs text-[var(--cg-text-muted)]">
                                  v{p.version ?? 1} · {p.runtime}
                                </p>
                              </div>
                              <StatusBadge status={p.status} />
                            </div>
                            <p className="line-clamp-2 font-body text-xs text-[var(--cg-text-muted)]">
                              {p.description || "Open integrated Project Hub IDE workspace."}
                            </p>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {tags.length > 0 ? (
                                  tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-text-muted)]"
                                    >
                                      {tag}
                                    </span>
                                  ))
                                ) : (
                                  <span className="rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-text-muted)]">
                                    {p.runtime}
                                  </span>
                                )}
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]"
                                aria-hidden="true"
                              />
                            </div>
                          </Link>
                          <div className="flex items-center justify-end gap-2 border-t border-[var(--cg-border)] pt-2">
                            <button
                              type="button"
                              disabled={busyProjectId === p.id}
                              onClick={() => void handleDuplicateProject(p.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-semibold text-[var(--cg-text-muted)] hover:text-[var(--cg-text)] disabled:opacity-50"
                            >
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyProjectId === p.id}
                              onClick={() => void handleToggleArchiveProject(p)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-semibold text-[var(--cg-text-muted)] hover:text-[var(--cg-text)] disabled:opacity-50"
                            >
                              {p.archivedAt ? (
                                <>
                                  <ArchiveRestore className="h-3 w-3" aria-hidden="true" />
                                  <span>Restore</span>
                                </>
                              ) : (
                                <>
                                  <Archive className="h-3 w-3" aria-hidden="true" />
                                  <span>Archive</span>
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* CHALLENGES TAB */}
          {activeTab === "challenges" && (
            <div className="flex flex-col gap-4">
              {challengeMsg && (
                <StatusBanner
                  variant="success"
                  title="Challenge update"
                  description={challengeMsg}
                />
              )}
              {templates.map((tpl) => {
                const submitted = submissions.find((s) => s.templateId === tpl.id);
                return (
                  <form
                    key={tpl.id}
                    onSubmit={(e) => void handleSubmitChallenge(tpl.id, e)}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
                        <Layers className="h-3 w-3" aria-hidden="true" />
                        {tpl.difficulty}
                      </span>
                      {submitted && (
                        <span className="text-xs font-semibold text-[var(--cg-success)]">
                          {submitted.status}
                        </span>
                      )}
                    </div>
                    <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
                      {tpl.title}
                    </h2>
                    <p className="font-body text-xs text-[var(--cg-text-muted)]">
                      {tpl.problemStatement}
                    </p>
                    <input
                      type="url"
                      placeholder="GitHub repository URL (optional)"
                      value={challengeUrls[tpl.id] ?? ""}
                      onChange={(e) =>
                        setChallengeUrls((p) => ({ ...p, [tpl.id]: e.target.value }))
                      }
                      className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
                    />
                    <textarea
                      required
                      minLength={10}
                      rows={2}
                      placeholder="Implementation notes & verification results..."
                      value={challengeNotes[tpl.id] ?? ""}
                      onChange={(e) =>
                        setChallengeNotes((p) => ({ ...p, [tpl.id]: e.target.value }))
                      }
                      className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingChallengeId === tpl.id}
                      className="rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                    >
                      {submittingChallengeId === tpl.id
                        ? "Submitting..."
                        : "Submit Challenge"}
                    </button>
                  </form>
                );
              })}
            </div>
          )}

          {/* ASSESSMENTS TAB */}
          {activeTab === "assessments" && (
            <div className="flex flex-col gap-4">
              {assessmentsLoading && (
                <StatusBanner variant="loading" title="Loading assessments..." />
              )}
              {assessmentsError && (
                <StatusBanner
                  variant="error"
                  title="Assessment error"
                  description={assessmentsError}
                />
              )}
              {resultMsg && (
                <StatusBanner
                  variant="success"
                  title="Assessment result"
                  description={resultMsg}
                />
              )}
              {assessments.map((a) => (
                <form
                  key={a.id}
                  onSubmit={(e) => void handleSubmitAssessment(a.id, e)}
                  className="flex flex-col gap-4 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
                        {a.title}
                      </h2>
                      <p className="text-xs capitalize text-[var(--cg-text-muted)]">
                        {a.kind} · Pass score {a.passingScore}%
                      </p>
                    </div>
                    <ClipboardCheck
                      className="h-5 w-5 text-[var(--cg-primary)]"
                      aria-hidden="true"
                    />
                  </div>
                  {a.questions.map((q, idx) => (
                    <fieldset
                      key={q.id}
                      className="space-y-2 border-t border-[var(--cg-border)] pt-3"
                    >
                      <legend className="text-xs font-semibold text-[var(--cg-text)]">
                        {idx + 1}. {q.prompt}
                      </legend>
                      {q.questionType === "short_answer" ||
                      q.questionType === "coding" ? (
                        <textarea
                          rows={2}
                          value={answers[q.id] ?? ""}
                          onChange={(e) =>
                            setAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2 text-xs"
                        />
                      ) : (
                        <div className="space-y-1.5">
                          {q.options.map((opt) => (
                            <label
                              key={opt.key}
                              className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--cg-border)] px-3 py-2 text-xs"
                            >
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                value={opt.key}
                                checked={answers[q.id] === opt.key}
                                onChange={(e) =>
                                  setAnswers((p) => ({
                                    ...p,
                                    [q.id]: e.target.value,
                                  }))
                                }
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </fieldset>
                  ))}
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                  >
                    Submit Assessment
                  </button>
                </form>
              ))}

              {attempts.length > 0 && (
                <section className="space-y-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
                  <h3 className="font-headline text-sm font-bold text-[var(--cg-text)]">
                    Recent Attempts ({attempts.length})
                  </h3>
                  <ul className="space-y-1.5 text-xs">
                    {attempts.slice(0, 5).map((att) => (
                      <li
                        key={att.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--cg-border)] px-3 py-2"
                      >
                        <span className="capitalize text-[var(--cg-text-muted)]">
                          {att.status}
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--cg-primary)]">
                          {att.score !== null ? `${att.score}%` : "Pending"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md">
          <StatusBanner variant="loading" title="Loading Project Hub..." />
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}

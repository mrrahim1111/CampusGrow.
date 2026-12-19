"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Folder,
  FolderOpen,
  History,
  Layers,
  Play,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

type StudioTab =
  | "overview"
  | "projects"
  | "workspace"
  | "challenges"
  | "assessments";

interface ProjectRow {
  id: string;
  title: string;
  description: string;
  runtime: string;
  status: string;
  version?: number;
  updatedAt?: string;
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
  technologiesJson: string[] | null;
  milestonesJson: string[] | null;
}

interface ProjectSubmissionRow {
  id: string;
  templateId: string;
  status: string;
  submissionUrl: string | null;
}

function StudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<StudioTab>(
    initialTab === "projects" ||
      initialTab === "workspace" ||
      initialTab === "assessments" ||
      initialTab === "challenges"
      ? initialTab
      : "overview",
  );

  // Practice Sandbox state (inside Workspace)
  const [practiceCode, setPracticeCode] = useState(
    'console.log("Hello from CampusGrow Studio!");',
  );
  const [practiceRuntime, setPracticeRuntime] = useState<"node22" | "python312">(
    "node22",
  );
  const [execOutput, setExecOutput] = useState<string | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  // Project Hub state
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [runtime, setRuntime] = useState<"node22" | "python312">("node22");
  const [creating, setCreating] = useState(false);
  const [hubNotice, setHubNotice] = useState<string | null>(null);
  const [workspaceQuery, setWorkspaceQuery] = useState("");

  // Challenges state
  const [templates, setTemplates] = useState<ProjectTemplateRow[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionRow[]>([]);
  const [submittingChallengeId, setSubmittingChallengeId] = useState<
    string | null
  >(null);
  const [challengeNotes, setChallengeNotes] = useState<Record<string, string>>(
    {},
  );
  const [challengeUrls, setChallengeUrls] = useState<Record<string, string>>(
    {},
  );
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

  async function handleRunPractice() {
    setExecError(null);
    setExecOutput(null);
    setRunning(true);
    try {
      const res = await apiFetch<{
        run: { status: string; stdoutExcerpt?: string; stderrExcerpt?: string };
      }>("/api/execution", {
        method: "POST",
        body: JSON.stringify({
          kind: "practice",
          runtime: practiceRuntime,
          code: practiceCode,
        }),
      });
      setExecOutput(
        `Status: ${res.run.status}\n${res.run.stdoutExcerpt ?? res.run.stderrExcerpt ?? ""}`,
      );
    } catch (err) {
      setExecError(
        err instanceof Error ? err.message : "Execution sandbox unavailable.",
      );
    } finally {
      setRunning(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setProjectsError(null);
    setHubNotice(null);
    setCreating(true);
    try {
      const res = await apiFetch<{ project: ProjectRow }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ title, description, runtime }),
      });
      setProjects((prev) => [res.project, ...prev]);

      if (aiPrompt.trim()) {
        try {
          await apiFetch(`/api/projects/${res.project.id}/generate`, {
            method: "POST",
            body: JSON.stringify({ prompt: aiPrompt.trim() }),
          });
          router.push(`/projects/${res.project.id}`);
          return;
        } catch (genErr) {
          setHubNotice(
            `Project created with starter workspace files. AI generation reported: ${
              genErr instanceof Error ? genErr.message : "Provider unavailable."
            }`,
          );
        }
      } else {
        router.push(`/projects/${res.project.id}`);
        return;
      }

      setTitle("");
      setDescription("");
      setAiPrompt("");
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : "Could not create project.",
      );
    } finally {
      setCreating(false);
    }
  }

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

  const latestProject = projects[0] ?? null;

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: "overview", label: "Studio" },
    { id: "projects", label: "Project Hub" },
    { id: "workspace", label: "Workspace" },
    { id: "challenges", label: "Challenges" },
    { id: "assessments", label: "Assessments" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      {/* Page Title */}
      <section className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.5px] text-[var(--cg-text)]">
          Studio
        </h1>
        <p className="font-body text-sm text-[var(--cg-text-muted)]">
          Build projects with AI. Manage everything in one place.
        </p>
      </section>

      {/* Scrollable Pill Tab Bar */}
      <div
        role="tablist"
        aria-label="Studio sections"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 font-label text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--cg-cta-dark-bg)] text-[var(--cg-cta-dark-text)] shadow-xs"
                  : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)] hover:text-[var(--cg-text)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* STITCH OVERVIEW: Project Hub vs Workspace + Recent Projects */}
      {activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          {/* Card 1: Project Hub (AI Coding Agent) */}
          <section aria-label="Project Hub">
            <article className="relative flex flex-col gap-4 overflow-hidden rounded-[24px] border border-[var(--cg-emerald-accent)]/25 bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-label text-xs font-semibold text-[var(--cg-hero-accent)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  AI Coding Agent
                </span>
                <span className="font-label text-xs font-semibold text-[var(--cg-hero-accent)]">
                  Project Hub
                </span>
              </div>

              {/* Mini Visual: Prompt -> App Preview */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="min-w-0 flex-1 rounded-lg bg-white/10 p-2">
                  <span className="block font-label text-[10px] font-semibold text-[var(--cg-hero-accent)]">
                    Prompt
                  </span>
                  <span className="font-code block truncate text-xs text-white/90">
                    &quot;AI study planner...&quot;
                  </span>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cg-emerald-accent)] text-[#101C35]">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-lg bg-[var(--cg-surface)] p-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="h-1.5 w-8 rounded-full bg-[var(--cg-text)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--cg-emerald-accent)]" />
                  </div>
                  <div className="h-2 w-full rounded-sm bg-[var(--cg-mint-glow)]" />
                  <div className="h-1.5 w-3/4 rounded-sm bg-[var(--cg-border)]" />
                </div>
              </div>

              <div>
                <h2 className="font-headline text-xl font-bold text-[var(--cg-hero-text)]">
                  Project Hub
                </h2>
                <p className="mt-1 font-body text-sm text-[var(--cg-hero-muted)]">
                  Turn your ideas into working projects with an AI coding agent.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("projects")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cg-mint-glow)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-mint)] shadow-sm transition-transform duration-150 active:scale-[0.98]"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                Start a Project
              </button>
            </article>
          </section>

          {/* Card 2: Workspace (Saved Projects) */}
          <section aria-label="Workspace">
            <article className="flex flex-col gap-4 rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-5 shadow-sm backdrop-blur-md">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--cg-text)]">
                    <Folder className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-code truncate">
                      {latestProject ? latestProject.title : "src / workspace"}
                    </span>
                  </div>
                  <p className="font-code truncate pl-5 text-xs text-[var(--cg-text-muted)]">
                    {latestProject
                      ? `${latestProject.runtime} · ${latestProject.status}`
                      : "index.js / main.py"}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold tabular-nums text-[var(--cg-on-mint)]">
                    <History className="h-3 w-3" aria-hidden="true" />
                    v{latestProject?.version ?? 1}
                  </span>
                  <span className="font-body text-[11px] text-[var(--cg-text-muted)]">
                    {projects.length} saved
                  </span>
                </div>
              </div>

              <div>
                <h2 className="font-headline text-xl font-bold text-[var(--cg-text)]">
                  Workspace
                </h2>
                <p className="mt-1 font-body text-sm text-[var(--cg-text-muted)]">
                  Open, edit, and continue your saved projects and code runs.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("workspace")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cg-cta-dark-bg)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-cta-dark-text)] shadow-sm transition-transform duration-150 active:scale-[0.98]"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                Open Workspace
              </button>
            </article>
          </section>

          {/* Recent Projects */}
          <section aria-label="Recent Projects" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
                Recent Projects
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("workspace")}
                className="font-label text-xs font-semibold text-[var(--cg-primary)] hover:underline"
              >
                View All
              </button>
            </div>

            {projectsLoading ? (
              <StatusBanner variant="loading" title="Loading saved projects..." />
            ) : projects.length === 0 ? (
              <StatusBanner
                variant="empty"
                title="No saved projects yet"
                description="Start your first project in Project Hub to scaffold files in your Workspace."
              />
            ) : (
              <div className="flex flex-col gap-2.5">
                {projects.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 shadow-xs transition-colors hover:border-[var(--cg-emerald-accent)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]">
                        <Code2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-title truncate text-sm font-semibold text-[var(--cg-text)]">
                          {p.title}
                        </h3>
                        <p className="font-body truncate text-xs capitalize text-[var(--cg-text-muted)]">
                          {p.runtime} · {p.status} · v{p.version ?? 1}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--cg-text-muted)]" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Studio Assessments & Challenges Quick Links */}
          <section aria-label="Skill Checks & Challenges" className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("challenges")}
              className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 text-left shadow-xs hover:border-[var(--cg-emerald-accent)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Challenges ({templates.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("assessments")}
              className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 text-left shadow-xs hover:border-[var(--cg-emerald-accent)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cg-surface-muted)] text-[var(--cg-primary)]">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-title text-sm font-semibold text-[var(--cg-text)]">
                Assessments ({assessments.length})
              </span>
            </button>
          </section>
        </div>
      )}

      {/* PROJECT HUB: AI Agent Builder */}
      {activeTab === "projects" && (
        <div className="flex flex-col gap-5">
          {projectsError && (
            <StatusBanner variant="error" title="Project error" description={projectsError} />
          )}
          {hubNotice && (
            <StatusBanner variant="info" title="Workspace created" description={hubNotice} />
          )}

          <form
            onSubmit={handleCreateProject}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
          >
            <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
              Start a Project (Project Hub)
            </h2>
            <p className="font-body text-xs text-[var(--cg-text-muted)]">
              Create a new project with starter files and optionally generate custom files with the AI agent.
            </p>
            <input
              type="text"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project title (e.g. REST Rate Limiter)"
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short project summary..."
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Optional AI Agent prompt (e.g. Scaffold a CLI expense tracker with unit tests)..."
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
            />
            <select
              aria-label="Project runtime"
              value={runtime}
              onChange={(e) => setRuntime(e.target.value as "node22" | "python312")}
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
            >
              <option value="node22">Node.js 22</option>
              <option value="python312">Python 3.12</option>
            </select>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cg-primary)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {creating ? "Creating..." : "Create & Open Workspace"}
            </button>
          </form>
        </div>
      )}

      {/* WORKSPACE: Saved Projects + Quick Sandbox Runner */}
      {activeTab === "workspace" && (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-bold text-[var(--cg-text)]">
                Saved Projects ({projects.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("projects")}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-primary)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                New in Project Hub
              </button>
            </div>

            {projects.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cg-text-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={workspaceQuery}
                  onChange={(e) => setWorkspaceQuery(e.target.value)}
                  placeholder="Search saved workspace projects..."
                  className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] py-2 pl-9 pr-3 text-xs"
                />
              </div>
            )}

            {projectsLoading ? (
              <StatusBanner variant="loading" title="Loading projects..." />
            ) : projects.length === 0 ? (
              <StatusBanner
                variant="empty"
                title="No saved projects"
                description="Use Project Hub to scaffold your first coding project."
              />
            ) : (
              projects
                .filter((p) => {
                  const q = workspaceQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    p.title.toLowerCase().includes(q) ||
                    p.description.toLowerCase().includes(q) ||
                    p.runtime.toLowerCase().includes(q)
                  );
                })
                .map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs hover:border-[var(--cg-emerald-accent)]"
                  >
                    <div className="min-w-0">
                      <h3 className="font-title truncate text-sm font-semibold text-[var(--cg-text)]">
                        {p.title}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[var(--cg-text-muted)]">
                        {p.description || "Open folders and files in Workspace"} · {p.runtime}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
                      v{p.version ?? 1} · {p.status}
                    </span>
                  </Link>
                ))
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
                Quick Sandbox Runner
              </h2>
              <select
                aria-label="Practice runtime"
                value={practiceRuntime}
                onChange={(e) =>
                  setPracticeRuntime(e.target.value as "node22" | "python312")
                }
                className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1 text-xs"
              >
                <option value="node22">Node.js 22</option>
                <option value="python312">Python 3.12</option>
              </select>
            </div>
            <textarea
              aria-label="Code editor"
              rows={7}
              value={practiceCode}
              onChange={(e) => setPracticeCode(e.target.value)}
              className="w-full rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-xs text-[var(--cg-code-text)]"
            />
            <button
              type="button"
              disabled={running}
              onClick={handleRunPractice}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {running ? "Running..." : "Run in Isolated Sandbox"}
            </button>
            {execError && (
              <StatusBanner variant="error" title="Sandbox notice" description={execError} />
            )}
            {execOutput && (
              <pre className="overflow-x-auto rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-xs text-[var(--cg-code-text)]">
                {execOutput}
              </pre>
            )}
          </section>
        </div>
      )}

      {/* CHALLENGES */}
      {activeTab === "challenges" && (
        <div className="flex flex-col gap-4">
          {challengeMsg && (
            <StatusBanner variant="success" title="Challenge update" description={challengeMsg} />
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
                  <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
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
                  {submittingChallengeId === tpl.id ? "Submitting..." : "Submit Project"}
                </button>
              </form>
            );
          })}
        </div>
      )}

      {/* ASSESSMENTS */}
      {activeTab === "assessments" && (
        <div className="flex flex-col gap-4">
          {assessmentsLoading && (
            <StatusBanner variant="loading" title="Loading assessments..." />
          )}
          {assessmentsError && (
            <StatusBanner variant="error" title="Assessment error" description={assessmentsError} />
          )}
          {resultMsg && (
            <StatusBanner variant="success" title="Assessment result" description={resultMsg} />
          )}
          {assessments.map((a) => (
            <form
              key={a.id}
              onSubmit={(e) => void handleSubmitAssessment(a.id, e)}
              className="flex flex-col gap-4 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
            >
              <div>
                <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
                  {a.title}
                </h2>
                <p className="text-xs capitalize text-[var(--cg-text-muted)]">
                  {a.kind} · Pass score {a.passingScore}%
                </p>
              </div>
              {a.questions.map((q, idx) => (
                <fieldset key={q.id} className="space-y-2 border-t border-[var(--cg-border)] pt-3">
                  <legend className="text-xs font-semibold text-[var(--cg-text)]">
                    {idx + 1}. {q.prompt}
                  </legend>
                  {q.questionType === "short_answer" || q.questionType === "coding" ? (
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
                              setAnswers((p) => ({ ...p, [q.id]: e.target.value }))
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
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md">
          <StatusBanner variant="loading" title="Loading Studio..." />
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}

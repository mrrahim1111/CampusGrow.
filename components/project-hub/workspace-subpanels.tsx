"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  CheckCircle2,
  GitBranch,
  History,
  Play,
  Rocket,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

export interface ProjectTestRow {
  id: string;
  suiteName: string;
  status: string;
  passedCount: number;
  failedCount: number;
  summary: string;
  outputExcerpt: string;
  createdAt: string;
}

export interface ProjectVersionRow {
  id: string;
  versionNumber: number;
  commitMessage: string;
  branchName: string;
  gitCommitSha: string | null;
  authorAgent: string;
  diffSummaryJson: Array<{
    path: string;
    change: "added" | "modified" | "deleted";
    linesAdded: number;
    linesRemoved: number;
  }> | null;
  createdAt: string;
}

export interface DeployTargetRow {
  provider: "vercel" | "cloudflare_pages" | "cloudflare_workers" | "github_pages" | "self_hosted";
  label: string;
  configured: boolean;
  requiresPayment: boolean;
  freeTierSummary: string;
  missingCredentials: string[];
}

export interface DeploymentRow {
  id: string;
  provider: string;
  environment: string;
  status: string;
  deploymentUrl: string | null;
  logsText: string;
  errorMessage: string | null;
  createdAt: string;
}

export function TestingDebugPanel(props: {
  projectId: string;
  runtime: string;
  tests: ProjectTestRow[];
  runnerConfigured: boolean;
  onRefresh: () => void;
  onAskDebugAgent: (instruction: string) => void;
}) {
  const [command, setCommand] = useState(
    props.runtime === "python312" ? "python3 -m pytest -q" : "npm test",
  );
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugSuggestion, setDebugSuggestion] = useState<string | null>(null);

  const passedTotal = props.tests.filter((t) => t.status === "passed").length;
  const failedTotal = props.tests.filter((t) => t.status === "failed").length;
  const passPct =
    props.tests.length > 0
      ? Math.round((passedTotal / props.tests.length) * 100)
      : 0;

  async function handleRunTests() {
    setError(null);
    setDebugSuggestion(null);
    setRunning(true);
    try {
      const res = await apiFetch<{
        debugSuggestion?: { output?: { summary?: string } } | null;
      }>(`/api/projects/${props.projectId}/tests`, {
        method: "POST",
        body: JSON.stringify({ command, autoDebugOnFailure: true }),
      });
      if (res.debugSuggestion?.output?.summary) {
        setDebugSuggestion(res.debugSuggestion.output.summary);
      }
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test execution failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <article className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-label text-xs font-semibold text-[var(--cg-text-muted)]">
              Automated Test Health
            </span>
            <h2 className="font-headline text-2xl font-bold tabular-nums text-[var(--cg-text)]">
              {props.tests.length > 0 ? `${passPct}% Passing` : "Not Run Yet"}
            </h2>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={() => void handleRunTests()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{running ? "Running..." : "Run Tests"}</span>
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            aria-label="Test command"
            className="min-w-0 flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-1.5 font-code text-xs"
          />
        </div>

        {!props.runnerConfigured && (
          <p className="font-body text-xs text-[var(--cg-text-muted)]">
            Requires `EXECUTION_RUNNER_URL` or `E2B_API_KEY` for isolated container execution.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[var(--cg-mint-glow)] p-3 text-[var(--cg-on-mint)]">
            <span className="block font-headline text-lg font-bold tabular-nums">
              {passedTotal}
            </span>
            <span className="font-label text-xs font-semibold">Passed Runs</span>
          </div>
          <div className="rounded-xl bg-red-500/10 p-3 text-[var(--cg-danger)]">
            <span className="block font-headline text-lg font-bold tabular-nums">
              {failedTotal}
            </span>
            <span className="font-label text-xs font-semibold">Failed Runs</span>
          </div>
        </div>
      </article>

      {error && (
        <StatusBanner variant="error" title="Test runner error" description={error} />
      )}

      {debugSuggestion && (
        <article className="rounded-2xl border border-[var(--cg-primary)] bg-[var(--cg-surface)] p-4">
          <p className="font-label text-xs font-semibold text-[var(--cg-primary)]">
            Debugging Agent Analysis
          </p>
          <p className="mt-1 font-body text-xs text-[var(--cg-text)]">
            {debugSuggestion}
          </p>
        </article>
      )}

      {props.tests.map((t) => (
        <article
          key={t.id}
          className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-code text-xs font-semibold text-[var(--cg-text)]">
              {t.suiteName}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize ${
                t.status === "passed"
                  ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                  : "bg-red-500/15 text-[var(--cg-danger)]"
              }`}
            >
              {t.status}
            </span>
          </div>
          <p className="font-body text-xs text-[var(--cg-text-muted)]">{t.summary}</p>
          {t.outputExcerpt && (
            <pre className="max-h-32 overflow-auto rounded-xl bg-[var(--cg-code-background)] p-2.5 font-code text-[11px] text-[var(--cg-code-text)]">
              {t.outputExcerpt}
            </pre>
          )}
          {t.status !== "passed" && (
            <button
              type="button"
              onClick={() =>
                props.onAskDebugAgent(
                  `Fix test failure for "${t.suiteName}": ${t.outputExcerpt.slice(0, 600)}`,
                )
              }
              className="inline-flex items-center justify-center gap-1.5 self-end rounded-full bg-[var(--cg-primary)] px-3.5 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
            >
              <Bug className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fix with Debugging Agent</span>
            </button>
          )}
        </article>
      ))}
    </section>
  );
}

export function GitVersionsPanel(props: {
  projectId: string;
  repoUrl?: string | null;
  defaultBranch?: string;
  versions: ProjectVersionRow[];
  onRefresh: () => void;
}) {
  const [commitMsg, setCommitMsg] = useState("");
  const [repoName, setRepoName] = useState(props.repoUrl ?? "");
  const [branch, setBranch] = useState(props.defaultBranch || "main");
  const [diffLines, setDiffLines] = useState<
    Array<{ type: "context" | "added" | "removed"; content: string }> | null
  >(null);
  const [diffTitle, setDiffTitle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSnapshot(e: React.FormEvent) {
    e.preventDefault();
    if (!commitMsg.trim()) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await apiFetch(`/api/projects/${props.projectId}/versions`, {
        method: "POST",
        body: JSON.stringify({
          action: "commit",
          commitMessage: commitMsg.trim(),
          branchName: branch,
        }),
      });
      setCommitMsg("");
      setNotice("Version snapshot recorded.");
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save snapshot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback(versionId: string) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await apiFetch(`/api/projects/${props.projectId}/versions`, {
        method: "POST",
        body: JSON.stringify({ action: "rollback", versionId }),
      });
      setNotice("Rolled back workspace files cleanly.");
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rollback failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleInspectDiff(versionId: string, prevVersionId: string | undefined, filePath: string) {
    try {
      const qs = new URLSearchParams({
        path: filePath,
        toId: versionId,
        ...(prevVersionId ? { fromId: prevVersionId } : {}),
      });
      const res = await apiFetch<{
        diff: Array<{ type: "context" | "added" | "removed"; content: string }>;
      }>(`/api/projects/${props.projectId}/versions?${qs.toString()}`);
      setDiffTitle(filePath);
      setDiffLines(res.diff);
    } catch {
      // Ignore diff errors silently
    }
  }

  async function handlePushGithub(e: React.FormEvent) {
    e.preventDefault();
    if (!repoName.trim()) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ repoUrl: string; syncedFiles: number }>(
        `/api/projects/${props.projectId}/git`,
        {
          method: "POST",
          body: JSON.stringify({
            repoName: repoName.trim(),
            branch,
            commitMessage: commitMsg.trim() || "Sync from CampusGrow Project Hub",
          }),
        },
      );
      setNotice(`Synced ${res.syncedFiles} files to ${res.repoUrl}`);
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "GitHub push failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      {error && (
        <StatusBanner variant="error" title="Git / Versioning notice" description={error} />
      )}
      {notice && (
        <StatusBanner variant="success" title="Updated" description={notice} />
      )}

      {/* Commit Snapshot */}
      <form
        onSubmit={handleSnapshot}
        className="flex flex-col gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4"
      >
        <h2 className="flex items-center gap-1.5 font-headline text-sm font-bold text-[var(--cg-text)]">
          <History className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
          Create Version Snapshot
        </h2>
        <input
          type="text"
          value={commitMsg}
          onChange={(e) => setCommitMsg(e.target.value)}
          placeholder="Commit message (e.g. feat: add API validation)"
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={busy || !commitMsg.trim()}
          className="rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
        >
          Commit Snapshot
        </button>
      </form>

      {/* GitHub Repository Sync */}
      <form
        onSubmit={handlePushGithub}
        className="flex flex-col gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4"
      >
        <h2 className="flex items-center gap-1.5 font-headline text-sm font-bold text-[var(--cg-text)]">
          <GitBranch className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
          Push to GitHub Repository
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={repoName}
            onChange={(e) => setRepoName(e.target.value)}
            placeholder="repo-name or owner/repo"
            className="col-span-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 font-code text-xs"
          />
          <input
            type="text"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="main"
            className="col-span-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 font-code text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !repoName.trim()}
          className="rounded-full bg-[var(--cg-cta-dark-bg)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)] disabled:opacity-50"
        >
          Sync Snapshot to GitHub
        </button>
      </form>

      {/* Diff Viewer */}
      {diffLines && (
        <section className="rounded-2xl border border-[var(--cg-primary)] bg-[var(--cg-code-background)] p-3 text-xs text-[var(--cg-code-text)]">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-code font-semibold">Diff: {diffTitle}</span>
            <button
              type="button"
              onClick={() => setDiffLines(null)}
              className="text-[11px] underline"
            >
              Close
            </button>
          </div>
          <div className="max-h-52 overflow-auto font-code text-[11px] leading-relaxed">
            {diffLines.map((line, i) => (
              <div
                key={i}
                className={
                  line.type === "added"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : line.type === "removed"
                      ? "bg-red-500/20 text-red-300"
                      : "opacity-75"
                }
              >
                {line.type === "added" ? "+ " : line.type === "removed" ? "- " : "  "}
                {line.content}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Timeline */}
      <div className="flex flex-col gap-2.5">
        {props.versions.map((v, idx) => {
          const prev = props.versions[idx + 1];
          return (
            <article
              key={v.id}
              className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-headline text-xs font-bold text-[var(--cg-text)]">
                    v{v.versionNumber} · {v.commitMessage}
                  </p>
                  <p className="font-code text-[11px] text-[var(--cg-text-muted)]">
                    {v.branchName} · by {v.authorAgent}
                    {v.gitCommitSha ? ` · ${v.gitCommitSha.slice(0, 7)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRollback(v.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-semibold text-[var(--cg-text)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Rollback
                </button>
              </div>
              {(v.diffSummaryJson?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {v.diffSummaryJson!.map((d) => (
                    <button
                      key={d.path}
                      type="button"
                      onClick={() => void handleInspectDiff(v.id, prev?.id, d.path)}
                      className="rounded-lg bg-[var(--cg-surface-muted)] px-2 py-0.5 font-code text-[11px] text-[var(--cg-text)] hover:underline"
                    >
                      {d.path} (+{d.linesAdded}/-{d.linesRemoved})
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function DeploySettingsPanel(props: {
  projectId: string;
  initialTitle: string;
  initialDescription: string;
  deployments: DeploymentRow[];
  onBack: () => void;
  onRefresh: () => void;
  onDeleteProject: () => void;
}) {
  const [targets, setTargets] = useState<DeployTargetRow[]>([]);
  const [selectedProvider, setSelectedProvider] =
    useState<DeployTargetRow["provider"]>("vercel");
  const [environment, setEnvironment] = useState<"preview" | "production">("preview");
  const [title, setTitle] = useState(props.initialTitle);
  const [description, setDescription] = useState(props.initialDescription);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ targets: DeployTargetRow[] }>(
      `/api/projects/${props.projectId}/deploy`,
    )
      .then((res) => setTargets(res.targets))
      .catch(() => {});
  }, [props.projectId]);

  async function handleDeploy(executeLive: boolean) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ deployment: DeploymentRow }>(
        `/api/projects/${props.projectId}/deploy`,
        {
          method: "POST",
          body: JSON.stringify({
            provider: selectedProvider,
            environment,
            executeLive,
          }),
        },
      );
      setNotice(res.deployment.logsText || `Deployment status: ${res.deployment.status}`);
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deployment error.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await apiFetch(`/api/projects/${props.projectId}`, {
        method: "PATCH",
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      setNotice("Project settings updated.");
      props.onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  const activeTarget = targets.find((t) => t.provider === selectedProvider);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={props.onBack}
          className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-[var(--cg-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspace
        </button>
        <h2 className="font-headline text-sm font-bold text-[var(--cg-text)]">
          Deploy & Settings
        </h2>
      </div>

      {error && <StatusBanner variant="error" title="Notice" description={error} />}
      {notice && <StatusBanner variant="success" title="Status" description={notice} />}

      {/* Deployment Target Card */}
      <article className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-base font-bold text-[var(--cg-text)]">
            Deployment Target
          </h3>
          {activeTarget && (
            <span
              className={`rounded-full px-2.5 py-0.5 font-label text-[11px] font-semibold ${
                activeTarget.configured
                  ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                  : "bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
              }`}
            >
              {activeTarget.configured ? "Credentials Ready" : "Config Prep Only"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Deployment provider"
            value={selectedProvider}
            onChange={(e) =>
              setSelectedProvider(e.target.value as DeployTargetRow["provider"])
            }
            className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
          >
            {targets.map((t) => (
              <option key={t.provider} value={t.provider}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Deployment environment"
            value={environment}
            onChange={(e) =>
              setEnvironment(e.target.value as "preview" | "production")
            }
            className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
          >
            <option value="preview">Preview</option>
            <option value="production">Production</option>
          </select>
        </div>

        {activeTarget && (
          <p className="font-body text-xs text-[var(--cg-text-muted)]">
            {activeTarget.freeTierSummary}
            {activeTarget.missingCredentials.length > 0
              ? ` Missing: ${activeTarget.missingCredentials.join(", ")}.`
              : ""}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDeploy(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--cg-border)] px-3 py-2 font-label text-xs font-semibold text-[var(--cg-text)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Prepare Config
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDeploy(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-3 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            Deploy
          </button>
        </div>

        {props.deployments.length > 0 && (
          <div className="rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-[11px] text-[var(--cg-code-text)]">
            {props.deployments.slice(0, 3).map((d) => (
              <div key={d.id} className="mb-1.5 last:mb-0">
                [{d.provider}/{d.environment}] {d.status} — {d.logsText}
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Project Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
      >
        <h3 className="font-headline text-base font-bold text-[var(--cg-text)]">
          Project Settings
        </h3>
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-[var(--cg-text)]">
            Project Name
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-[var(--cg-text)]">
            Description
          </span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-xs"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-cta-dark-bg)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)]"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Settings
        </button>
      </form>

      {/* Danger Zone */}
      <section className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-danger)]/50 bg-red-500/10 p-4">
        <div className="flex items-center gap-1.5 text-[var(--cg-danger)]">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <h3 className="font-headline text-sm font-bold">Danger Zone</h3>
        </div>
        <p className="font-body text-xs text-[var(--cg-text-muted)]">
          Deleting this project permanently removes its workspace files, version snapshots, and deployment records.
        </p>
        <button
          type="button"
          onClick={props.onDeleteProject}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-danger)] px-4 py-2 font-label text-xs font-semibold text-white"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete Project
        </button>
      </section>
    </section>
  );
}

export function ArchitectureReviewBanner(props: {
  summary: string;
  status: string;
  onApprove?: () => void;
}) {
  return (
    <article className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
      <div className="min-w-0">
        <span className="font-label text-[11px] font-semibold uppercase text-[var(--cg-primary)]">
          Architecture · {props.status}
        </span>
        <p className="line-clamp-2 font-body text-xs text-[var(--cg-text-muted)]">
          {props.summary}
        </p>
      </div>
      {props.status !== "approved" && props.onApprove && (
        <button
          type="button"
          onClick={props.onApprove}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--cg-primary)] px-3 py-1.5 font-label text-[11px] font-semibold text-[var(--cg-on-primary)]"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Approve
        </button>
      )}
    </article>
  );
}

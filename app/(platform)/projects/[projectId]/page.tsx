"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  FolderPlus,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

interface ProjectFileRow {
  id: string;
  path: string;
  mimeType?: string;
  sizeBytes: number;
  sha256?: string;
}

interface GenerationJobRow {
  id: string;
  status: string;
  prompt?: string | null;
  summary?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

interface ExecutionRunRow {
  id: string;
  kind: string;
  status: string;
  exitCode: number | null;
  stdoutExcerpt?: string | null;
  stderrExcerpt?: string | null;
}

interface ProjectDetail {
  project: {
    id: string;
    title: string;
    description: string;
    runtime: string;
    status: string;
    version?: number;
  };
  files: ProjectFileRow[];
  jobs: GenerationJobRow[];
  runs: ExecutionRunRow[];
}

interface TreeFolderNode {
  kind: "folder";
  name: string;
  path: string;
  children: TreeNode[];
}

interface TreeFileNode {
  kind: "file";
  name: string;
  file: ProjectFileRow;
}

type TreeNode = TreeFolderNode | TreeFileNode;

function buildWorkspaceTree(files: ProjectFileRow[]): TreeNode[] {
  interface MutableFolder {
    name: string;
    path: string;
    folders: Map<string, MutableFolder>;
    files: ProjectFileRow[];
  }

  const root: MutableFolder = { name: "", path: "", folders: new Map(), files: [] };

  for (const file of files) {
    const parts = file.path.split("/").filter(Boolean);
    let cursor = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i]!;
      const folderPath = cursor.path ? `${cursor.path}/${seg}` : seg;
      let next = cursor.folders.get(seg);
      if (!next) {
        next = { name: seg, path: folderPath, folders: new Map(), files: [] };
        cursor.folders.set(seg, next);
      }
      cursor = next;
    }
    cursor.files.push(file);
  }

  function finalize(folder: MutableFolder): TreeNode[] {
    const folderNodes: TreeFolderNode[] = Array.from(folder.folders.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((sub) => ({
        kind: "folder",
        name: sub.name,
        path: sub.path,
        children: finalize(sub),
      }));

    const fileNodes: TreeFileNode[] = folder.files
      .filter((f) => !f.path.endsWith("/.gitkeep") && f.path !== ".gitkeep")
      .sort((a, b) => a.path.localeCompare(b.path))
      .map((f) => ({
        kind: "file",
        name: f.path.split("/").pop() ?? f.path,
        file: f,
      }));

    return [...folderNodes, ...fileNodes];
  }

  return finalize(root);
}

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedPath, setSelectedPath] = useState<string>("");
  const [fileContent, setFileContent] = useState<string>("");
  const [newFilePath, setNewFilePath] = useState<string>("");
  const [newFolderPath, setNewFolderPath] = useState<string>("");
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [savingFile, setSavingFile] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [running, setRunning] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);
  const selectedPathRef = useRef<string>("");

  useEffect(() => {
    selectedPathRef.current = selectedPath;
  }, [selectedPath]);

  const loadFile = useCallback(
    async (filePath: string) => {
      try {
        const res = await apiFetch<{ content: string }>(
          `/api/projects/${params.projectId}/files?path=${encodeURIComponent(filePath)}`,
        );
        setSelectedPath(filePath);
        setFileContent(res.content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read file.");
      }
    },
    [params.projectId],
  );

  function triggerReload() {
    setRefreshTick((t) => t + 1);
  }

  useEffect(() => {
    let active = true;
    apiFetch<ProjectDetail>(`/api/projects/${params.projectId}`)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        const currentSelected = selectedPathRef.current;
        const targetFile =
          (currentSelected
            ? res.files.find(
                (f) =>
                  f.path === currentSelected &&
                  !f.path.endsWith("/.gitkeep") &&
                  f.path !== ".gitkeep",
              )
            : undefined) ??
          res.files.find(
            (f) => !f.path.endsWith("/.gitkeep") && f.path !== ".gitkeep",
          );
        if (targetFile) {
          void apiFetch<{ content: string }>(
            `/api/projects/${params.projectId}/files?path=${encodeURIComponent(targetFile.path)}`,
          )
            .then((fileRes) => {
              if (!active) return;
              selectedPathRef.current = targetFile.path;
              setSelectedPath(targetFile.path);
              setFileContent(fileRes.content);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load project.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.projectId, refreshTick]);

  async function handleSaveFile() {
    if (!selectedPath) return;
    setError(null);
    setNotice(null);
    setSavingFile(true);
    try {
      const res = await apiFetch<{ project: ProjectDetail["project"] }>(
        `/api/projects/${params.projectId}/files`,
        {
          method: "PUT",
          body: JSON.stringify({ path: selectedPath, content: fileContent }),
        },
      );
      setDetail((prev) =>
        prev ? { ...prev, project: { ...prev.project, ...res.project } } : prev,
      );
      setNotice(`Saved ${selectedPath}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save file.");
    } finally {
      setSavingFile(false);
    }
  }

  async function handleCreateFile(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newFilePath.trim().replace(/^\/+|\/+$/g, "");
    if (!cleaned) return;
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/projects/${params.projectId}/files`, {
        method: "PUT",
        body: JSON.stringify({ path: cleaned, content: "" }),
      });
      setNewFilePath("");
      selectedPathRef.current = cleaned;
      setSelectedPath(cleaned);
      setFileContent("");
      setNotice(`Created ${cleaned} in Workspace`);
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create file.");
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newFolderPath.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!cleaned) return;
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/projects/${params.projectId}/files`, {
        method: "PUT",
        body: JSON.stringify({ path: `${cleaned}/.gitkeep`, content: "" }),
      });
      setCollapsedFolders((prev) => {
        const next = new Set(prev);
        next.delete(cleaned);
        return next;
      });
      setNewFilePath(`${cleaned}/`);
      setNewFolderPath("");
      setShowFolderInput(false);
      setNotice(`Created folder "${cleaned}/". Add files inside it below.`);
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create folder.");
    }
  }

  function toggleFolder(folderPath: string) {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  }

  const fileTree = useMemo(
    () => buildWorkspaceTree(detail?.files ?? []),
    [detail?.files],
  );
  const visibleFileCount = useMemo(
    () =>
      (detail?.files ?? []).filter(
        (f) => !f.path.endsWith("/.gitkeep") && f.path !== ".gitkeep",
      ).length,
    [detail?.files],
  );

  async function handleDeleteFile(pathToDelete: string) {
    setError(null);
    try {
      await apiFetch(
        `/api/projects/${params.projectId}/files?path=${encodeURIComponent(pathToDelete)}`,
        { method: "DELETE" },
      );
      setSelectedPath("");
      setFileContent("");
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete file.");
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setError(null);
    setNotice(null);
    setGenerating(true);
    try {
      await apiFetch(`/api/projects/${params.projectId}/generate`, {
        method: "POST",
        body: JSON.stringify({ prompt: aiPrompt.trim() }),
      });
      setAiPrompt("");
      setNotice("AI Project Hub files generated.");
      triggerReload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "AI generation unavailable.",
      );
      triggerReload();
    } finally {
      setGenerating(false);
    }
  }

  async function handleRetryJob(jobId: string) {
    setError(null);
    try {
      await apiFetch(`/api/projects/${params.projectId}/jobs`, {
        method: "POST",
        body: JSON.stringify({ jobId, action: "retry" }),
      });
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed.");
      triggerReload();
    }
  }

  async function handleRunCurrentFile() {
    if (!detail || !fileContent.trim()) return;
    setError(null);
    setNotice(null);
    setRunning(true);
    try {
      const res = await apiFetch<{ run: ExecutionRunRow }>("/api/execution", {
        method: "POST",
        body: JSON.stringify({
          projectId: detail.project.id,
          kind: "run",
          runtime: detail.project.runtime === "python312" ? "python312" : "node22",
          code: fileContent,
        }),
      });
      setNotice(`Sandbox run status: ${res.run.status}`);
      triggerReload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Execution sandbox unavailable.",
      );
      triggerReload();
    } finally {
      setRunning(false);
    }
  }

  async function handleDeleteProject() {
    await apiFetch(`/api/projects/${params.projectId}`, { method: "DELETE" });
    router.push("/studio?tab=workspace");
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading project workspace..." />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner
          variant="error"
          title="Project unavailable"
          description={error ?? "Project not found."}
        />
      </div>
    );
  }

  function renderTreeNodes(nodes: TreeNode[], depth = 0) {
    return nodes.map((node) => {
      if (node.kind === "folder") {
        const isOpen = !collapsedFolders.has(node.path);
        return (
          <div key={node.path} className="flex flex-col">
            <div
              className="flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--cg-surface-muted)]"
              style={{ paddingLeft: `${8 + depth * 14}px` }}
            >
              <button
                type="button"
                onClick={() => toggleFolder(node.path)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left font-medium text-[var(--cg-text)]"
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--cg-text-muted)]" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--cg-text-muted)]" aria-hidden="true" />
                )}
                {isOpen ? (
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--cg-primary)]" aria-hidden="true" />
                ) : (
                  <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--cg-primary)]" aria-hidden="true" />
                )}
                <span className="font-code truncate">{node.name}</span>
              </button>
              <button
                type="button"
                aria-label={`New file inside ${node.path}`}
                title={`Add file in ${node.path}/`}
                onClick={() => {
                  setCollapsedFolders((prev) => {
                    const next = new Set(prev);
                    next.delete(node.path);
                    return next;
                  });
                  setNewFilePath(`${node.path}/`);
                }}
                className="rounded p-1 text-[var(--cg-text-muted)] hover:bg-[var(--cg-background)] hover:text-[var(--cg-primary)]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            {isOpen && (
              <div>
                {node.children.length > 0 ? (
                  renderTreeNodes(node.children, depth + 1)
                ) : (
                  <p
                    className="py-1 font-body text-[11px] italic text-[var(--cg-text-muted)]"
                    style={{ paddingLeft: `${26 + depth * 14}px` }}
                  >
                    Empty folder
                  </p>
                )}
              </div>
            )}
          </div>
        );
      }

      const f = node.file;
      const isSelected = selectedPath === f.path;
      return (
        <div
          key={f.id}
          className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs ${
            isSelected
              ? "bg-[var(--cg-mint-glow)] font-semibold text-[var(--cg-on-mint)]"
              : "text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
          }`}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
        >
          <button
            type="button"
            onClick={() => void loadFile(f.path)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left font-code"
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{node.name}</span>
          </button>
          <button
            type="button"
            aria-label={`Delete ${f.path}`}
            onClick={() => void handleDeleteFile(f.path)}
            className="rounded p-0.5 hover:text-[var(--cg-danger)]"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      );
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      <div className="flex items-center justify-between">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-[var(--cg-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Studio
        </Link>
        <button
          type="button"
          onClick={() => void handleDeleteProject()}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-danger)]/40 px-3 py-1 font-label text-xs font-semibold text-[var(--cg-danger)]"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
      </div>

      {/* Project Summary Card */}
      <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
        <div className="flex items-start justify-between gap-2">
          <h1 className="font-headline text-xl font-bold">{detail.project.title}</h1>
          <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 font-label text-[11px] font-semibold capitalize text-[var(--cg-hero-accent)]">
            v{detail.project.version ?? 1} · {detail.project.status}
          </span>
        </div>
        <p className="mt-1.5 font-body text-xs text-[var(--cg-hero-muted)]">
          {detail.project.description || "Workspace project"} ·{" "}
          {detail.project.runtime}
        </p>
      </section>

      {error && (
        <StatusBanner variant="error" title="Workspace notice" description={error} />
      )}
      {notice && (
        <StatusBanner variant="success" title="Updated" description={notice} />
      )}

      {/* AI Project Hub Generation */}
      <form
        onSubmit={handleGenerate}
        className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm"
      >
        <h2 className="flex items-center gap-1.5 font-headline text-sm font-bold text-[var(--cg-text)]">
          <Sparkles className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
          AI Project Hub Generator
        </h2>
        <textarea
          rows={2}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="Describe files or features to generate..."
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2.5 text-xs"
        />
        <button
          type="submit"
          disabled={generating || !aiPrompt.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {generating ? "Generating..." : "Generate Project Files"}
        </button>
      </form>

      {/* Workspace Folders & Files */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-sm font-bold text-[var(--cg-text)]">
            Workspace Explorer ({visibleFileCount} files)
          </h2>
          <button
            type="button"
            onClick={() => setShowFolderInput((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-primary)] hover:border-[var(--cg-primary)]"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            New Folder
          </button>
        </div>

        {showFolderInput && (
          <form onSubmit={handleCreateFolder} className="flex gap-2">
            <input
              type="text"
              value={newFolderPath}
              onChange={(e) => setNewFolderPath(e.target.value)}
              placeholder="Folder path (e.g. src/services)"
              className="flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-1.5 font-code text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--cg-primary)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
            >
              Create
            </button>
          </form>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2">
            <div className="max-h-72 overflow-y-auto">
              {fileTree.length === 0 ? (
                <p className="p-2 font-body text-xs text-[var(--cg-text-muted)]">
                  No files yet. Create a folder or add a file below.
                </p>
              ) : (
                renderTreeNodes(fileTree)
              )}
            </div>

            <form onSubmit={handleCreateFile} className="flex gap-1.5 border-t border-[var(--cg-border)] pt-2">
              <input
                type="text"
                value={newFilePath}
                onChange={(e) => setNewFilePath(e.target.value)}
                placeholder="src/utils.js"
                aria-label="New file path"
                className="min-w-0 flex-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-1.5 font-code text-xs"
              />
              <button
                type="submit"
                aria-label="Add file"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-1.5 font-label text-xs font-semibold text-[var(--cg-primary)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>

          {selectedPath ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between rounded-lg bg-[var(--cg-background)] px-3 py-1.5 text-xs">
                <span className="font-code font-medium text-[var(--cg-text)]">
                  {selectedPath}
                </span>
                <span className="font-label text-[11px] text-[var(--cg-text-muted)]">
                  Saved to Workspace
                </span>
              </div>
              <textarea
                aria-label={`Editing ${selectedPath}`}
                rows={10}
                value={fileContent}
                onChange={(e) => setFileContent(e.target.value)}
                className="w-full rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-xs text-[var(--cg-code-text)]"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={savingFile}
                  onClick={() => void handleSaveFile()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {savingFile ? "Saving..." : "Save to Workspace"}
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void handleRunCurrentFile()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-cta-dark-bg)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {running ? "Running..." : "Run File"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-xl border border-dashed border-[var(--cg-border)] p-6 text-center text-xs text-[var(--cg-text-muted)]">
              Select a file from a folder on the left or create a new file to start editing.
            </div>
          )}
        </div>
      </section>

      {/* Generation Jobs & Execution History */}
      {detail.jobs.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm">
          <h2 className="font-headline text-sm font-bold text-[var(--cg-text)]">
            Generation Jobs
          </h2>
          {detail.jobs.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] p-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold capitalize text-[var(--cg-text)]">
                  {job.status}
                </p>
                {job.errorMessage && (
                  <p className="truncate text-[11px] text-[var(--cg-danger)]">
                    {job.errorMessage}
                  </p>
                )}
              </div>
              {(job.status === "failed" || job.status === "canceled") && (
                <button
                  type="button"
                  onClick={() => void handleRetryJob(job.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-1 font-semibold text-[var(--cg-primary)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

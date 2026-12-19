"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowUp,
  Bug,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCode2,
  Folder,
  FolderOpen,
  FolderPlus,
  History,
  Lock,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  Search,
  Sparkles,
  Terminal as TerminalIcon,
  Trash2,
  X,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { AmbientProjectBackdrop } from "@/components/project-hub/ambient-backdrop";
import { MobileSyntaxCodeEditor } from "@/components/project-hub/code-editor";
import {
  ArchitectureReviewBanner,
  type DeploymentRow,
  DeploySettingsPanel,
  GitVersionsPanel,
  type ProjectTestRow,
  type ProjectVersionRow,
  TestingDebugPanel,
} from "@/components/project-hub/workspace-subpanels";
import { apiFetch } from "@/lib/api-client";

type WorkspaceTab = "overview" | "ai" | "files" | "terminal" | "preview";
type SubView = "none" | "tests" | "git" | "deploy";

interface ProjectFileRow {
  id: string;
  path: string;
  mimeType?: string;
  sizeBytes: number;
  sha256?: string;
}

interface AgentTaskRow {
  id: string;
  agentRole: string;
  promptSummary: string;
  filesTouchedJson: string[] | null;
  responseJson: {
    summary?: string;
    analysis?: string;
    recommendedCommands?: string[];
    warnings?: string[];
  } | null;
  createdAt: string;
}

interface ExecutionLogRow {
  id: string;
  command: string;
  stream: string;
  content: string;
  createdAt: string;
}

interface DevelopmentTaskRow {
  id: string;
  agentRole: string;
  title: string;
  status: string;
}

interface ArchitectureRow {
  id: string;
  version: number;
  summary: string;
  status: string;
}

interface ProjectWorkspaceDetail {
  project: {
    id: string;
    title: string;
    description: string;
    runtime: string;
    status: string;
    version: number;
    repoUrl?: string | null;
    defaultBranch?: string;
  };
  files: ProjectFileRow[];
  architectures?: ArchitectureRow[];
  tasks?: DevelopmentTaskRow[];
  agentTasks?: AgentTaskRow[];
  logs?: ExecutionLogRow[];
  tests?: ProjectTestRow[];
  versions?: ProjectVersionRow[];
  deployments?: DeploymentRow[];
  executionCapabilities?: {
    configured: boolean;
    providerKind: string;
    supportedRuntimes: string[];
  };
}

interface ProviderOption {
  slug: string;
  displayName: string;
  configured: boolean;
  defaultModelId: string;
  models: Array<{ modelId: string; displayName: string }>;
}

const AGENT_OPTIONS = [
  { role: "backend_developer", label: "Backend Dev" },
  { role: "frontend_developer", label: "Frontend Dev" },
  { role: "software_architect", label: "Architect" },
  { role: "project_manager", label: "Project Mgr" },
  { role: "database_engineer", label: "Database Eng" },
  { role: "debugging", label: "Debugger" },
  { role: "testing", label: "Tester" },
  { role: "code_review", label: "Code Review" },
  { role: "security", label: "Security" },
  { role: "documentation", label: "Docs" },
  { role: "deployment", label: "Deploy Agent" },
] as const;

type TreeFolderNode = {
  kind: "folder";
  name: string;
  path: string;
  children: TreeNode[];
};

type TreeFileNode = {
  kind: "file";
  name: string;
  file: ProjectFileRow;
};

type TreeNode = TreeFolderNode | TreeFileNode;

function buildWorkspaceTree(files: ProjectFileRow[]): TreeNode[] {
  type MutableFolder = {
    name: string;
    path: string;
    folders: Map<string, MutableFolder>;
    files: ProjectFileRow[];
  };
  const root: MutableFolder = {
    name: "",
    path: "",
    folders: new Map(),
    files: [],
  };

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

function ProjectWorkspaceContent() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const viewParam = searchParams.get("view");

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    tabParam === "ai" ||
      tabParam === "files" ||
      tabParam === "terminal" ||
      tabParam === "preview"
      ? tabParam
      : "overview",
  );
  const [subView, setSubView] = useState<SubView>(
    viewParam === "tests" || viewParam === "git" || viewParam === "deploy"
      ? viewParam
      : "none",
  );

  const [detail, setDetail] = useState<ProjectWorkspaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Files & Code Editor state (Screen 08)
  const [selectedPath, setSelectedPath] = useState("");
  const [savedContent, setSavedContent] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [draftsByPath, setDraftsByPath] = useState<
    Record<string, { content: string; saved: string }>
  >({});
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState("");
  const [treeOpen, setTreeOpen] = useState(true);
  const [fileSearch, setFileSearch] = useState("");
  const [newFilePath, setNewFilePath] = useState("");
  const [newFolderPath, setNewFolderPath] = useState("");
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(
    new Set(),
  );
  const [savingFile, setSavingFile] = useState(false);
  const selectedPathRef = useRef("");

  // AI Agent Chat state (Screen 07)
  const [selectedAgent, setSelectedAgent] = useState("backend_developer");
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [agentPrompt, setAgentPrompt] = useState("");
  const [applyAgentFiles, setApplyAgentFiles] = useState(true);
  const [runningAgent, setRunningAgent] = useState(false);

  // Terminal state (Screen 09)
  const [terminalCmd, setTerminalCmd] = useState("");
  const [terminalBusy, setTerminalBusy] = useState(false);
  const [clearedLogIds, setClearedLogIds] = useState<Set<string>>(new Set());

  // Preview state (Screen 10)
  const [previewFrame, setPreviewFrame] = useState<"mobile" | "tablet" | "web">(
    "mobile",
  );
  const [previewData, setPreviewData] = useState<{
    mode: "live_runner" | "static_bundle" | "unavailable";
    previewUrl: string | null;
    srcDoc: string | null;
    message: string;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    selectedPathRef.current = selectedPath;
  }, [selectedPath]);

  const triggerReload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const loadFile = useCallback(
    async (filePath: string) => {
      try {
        const cached = draftsByPath[filePath];
        if (cached && cached.content !== cached.saved) {
          selectedPathRef.current = filePath;
          setSelectedPath(filePath);
          setSavedContent(cached.saved);
          setFileContent(cached.content);
          setOpenTabs((prev) =>
            prev.includes(filePath) ? prev : [...prev.slice(-4), filePath],
          );
          return;
        }
        const res = await apiFetch<{ content: string }>(
          `/api/projects/${params.projectId}/files?path=${encodeURIComponent(filePath)}`,
        );
        selectedPathRef.current = filePath;
        setSelectedPath(filePath);
        setSavedContent(res.content);
        setFileContent(res.content);
        setDraftsByPath((prev) => ({
          ...prev,
          [filePath]: { content: res.content, saved: res.content },
        }));
        setOpenTabs((prev) =>
          prev.includes(filePath) ? prev : [...prev.slice(-4), filePath],
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read file.");
      }
    },
    [draftsByPath, params.projectId],
  );

  const loadPreview = useCallback(async () => {
    setPreviewLoading(true);
    try {
      const res = await apiFetch<{ preview: typeof previewData }>(
        `/api/projects/${params.projectId}/preview`,
      );
      setPreviewData(res.preview);
    } catch {
      // ignore cleanly
    } finally {
      setPreviewLoading(false);
    }
  }, [params.projectId]);

  useEffect(() => {
    let active = true;
    apiFetch<ProjectWorkspaceDetail>(`/api/projects/${params.projectId}`)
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
              setSavedContent(fileRes.content);
              setFileContent(fileRes.content);
              setOpenTabs((prev) =>
                prev.includes(targetFile.path)
                  ? prev
                  : [...prev, targetFile.path],
              );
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

    apiFetch<{ providers: ProviderOption[] }>("/api/ai/models")
      .then((res) => {
        if (active) setProviders(res.providers.filter((p) => p.configured));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [params.projectId, refreshTick]);

  useEffect(() => {
    if (activeTab !== "preview") return;
    let active = true;
    apiFetch<{ preview: typeof previewData }>(
      `/api/projects/${params.projectId}/preview`,
    )
      .then((res) => {
        if (active) setPreviewData(res.preview);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTab, refreshTick, params.projectId]);

  async function handleSaveFile() {
    if (!selectedPath) return;
    setError(null);
    setNotice(null);
    setSavingFile(true);
    try {
      const res = await apiFetch<{ project: ProjectWorkspaceDetail["project"] }>(
        `/api/projects/${params.projectId}/files`,
        {
          method: "PUT",
          body: JSON.stringify({ path: selectedPath, content: fileContent }),
        },
      );
      setSavedContent(fileContent);
      setDraftsByPath((prev) => ({
        ...prev,
        [selectedPath]: { content: fileContent, saved: fileContent },
      }));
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
      setSavedContent("");
      setFileContent("");
      setOpenTabs((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
      setNotice(`Created ${cleaned}`);
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create file.");
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newFolderPath
      .trim()
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "");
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
      setNotice(`Created folder "${cleaned}/"`);
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create folder.");
    }
  }

  async function handleDeleteFile(pathToDelete: string) {
    setError(null);
    try {
      await apiFetch(
        `/api/projects/${params.projectId}/files?path=${encodeURIComponent(pathToDelete)}`,
        { method: "DELETE" },
      );
      if (selectedPath === pathToDelete) {
        selectedPathRef.current = "";
        setSelectedPath("");
        setFileContent("");
        setSavedContent("");
      }
      setOpenTabs((prev) => prev.filter((p) => p !== pathToDelete));
      setDraftsByPath((prev) => {
        const next = { ...prev };
        delete next[pathToDelete];
        return next;
      });
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete file.");
    }
  }

  async function handleRenameFile(e: React.FormEvent) {
    e.preventDefault();
    if (!renamingPath) return;
    const cleaned = renameTarget.trim().replace(/^\/+|\/+$/g, "");
    if (!cleaned || cleaned === renamingPath) {
      setRenamingPath(null);
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ fromPath: string; toPath: string }>(
        `/api/projects/${params.projectId}/files`,
        {
          method: "PATCH",
          body: JSON.stringify({ fromPath: renamingPath, toPath: cleaned }),
        },
      );
      setOpenTabs((prev) =>
        prev.map((tab) => (tab === res.fromPath ? res.toPath : tab)),
      );
      setDraftsByPath((prev) => {
        const next = { ...prev };
        const existing = next[res.fromPath];
        if (existing) {
          delete next[res.fromPath];
          next[res.toPath] = existing;
        }
        return next;
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              files: prev.files.map((f) =>
                f.path === res.fromPath ? { ...f, path: res.toPath } : f,
              ),
            }
          : prev,
      );
      if (selectedPath === res.fromPath) {
        selectedPathRef.current = res.toPath;
        setSelectedPath(res.toPath);
      }
      setRenamingPath(null);
      setRenameTarget("");
      setNotice(`Renamed ${res.fromPath} to ${res.toPath}`);
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rename file.");
    }
  }

  async function handleRunAgent(customInstruction?: string, overrideRole?: string) {
    const prompt = (customInstruction ?? agentPrompt).trim();
    if (!prompt) return;
    setError(null);
    setNotice(null);
    setRunningAgent(true);
    try {
      const res = await apiFetch<{
        providerSlug: string;
        modelId: string;
        writtenPaths: string[];
        output: { summary: string };
      }>(`/api/projects/${params.projectId}/agents`, {
        method: "POST",
        body: JSON.stringify({
          agentRole: overrideRole ?? selectedAgent,
          instruction: prompt,
          ...(selectedProvider ? { preferredProvider: selectedProvider } : {}),
          applyFiles: applyAgentFiles,
        }),
      });
      if (!customInstruction) setAgentPrompt("");
      setNotice(
        `${res.providerSlug} (${res.modelId}): ${res.output.summary}${
          res.writtenPaths.length > 0
            ? ` · Updated ${res.writtenPaths.length} file(s)`
            : ""
        }`,
      );
      triggerReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI agent request failed.");
    } finally {
      setRunningAgent(false);
    }
  }

  async function handleRunTerminal(cmdInput?: string) {
    const cmd = (cmdInput ?? terminalCmd).trim();
    if (!cmd) return;
    setError(null);
    setNotice(null);
    setTerminalBusy(true);
    try {
      await apiFetch(`/api/projects/${params.projectId}/terminal`, {
        method: "POST",
        body: JSON.stringify({ command: cmd }),
      });
      if (!cmdInput) setTerminalCmd("");
      triggerReload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terminal execution unavailable.",
      );
      triggerReload();
    } finally {
      setTerminalBusy(false);
    }
  }

  async function handleDeleteProject() {
    await apiFetch(`/api/projects/${params.projectId}`, { method: "DELETE" });
    router.push("/studio");
  }

  const filteredFiles = useMemo(() => {
    const all = detail?.files ?? [];
    const q = fileSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter((f) => f.path.toLowerCase().includes(q));
  }, [detail?.files, fileSearch]);

  const fileTree = useMemo(() => buildWorkspaceTree(filteredFiles), [filteredFiles]);
  const visibleFileCount = useMemo(
    () =>
      (detail?.files ?? []).filter(
        (f) => !f.path.endsWith("/.gitkeep") && f.path !== ".gitkeep",
      ).length,
    [detail?.files],
  );

  const hasUnsavedChanges = selectedPath !== "" && fileContent !== savedContent;

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading Project Hub Workspace..." />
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

  const tasks = detail.tasks ?? [];
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const progressPct =
    tasks.length > 0
      ? Math.round((completedTasks / tasks.length) * 100)
      : detail.project.status === "tests_passed" ||
          detail.project.status === "build_passed"
        ? 100
        : detail.project.status === "generated"
          ? 65
          : 25;

  const runnerConfigured = detail.executionCapabilities?.configured ?? false;
  const latestArch = detail.architectures?.[0];
  const tests = detail.tests ?? [];
  const failedTestsCount = tests.filter((t) => t.status !== "passed").length;
  const versions = detail.versions ?? [];
  const latestVersion = versions[0];
  const logs = (detail.logs ?? []).filter((l) => !clearedLogIds.has(l.id));

  function toggleFolder(folderPath: string) {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  }

  function renderTreeNodes(nodes: TreeNode[], depth = 0) {
    return nodes.map((node) => {
      if (node.kind === "folder") {
        const isOpen = !collapsedFolders.has(node.path);
        return (
          <div key={node.path} className="flex flex-col">
            <div
              className="flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--cg-surface-muted)]"
              style={{ paddingLeft: `${8 + depth * 12}px` }}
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
                aria-label={`Add file inside ${node.path}`}
                onClick={() => {
                  setCollapsedFolders((p) => {
                    const next = new Set(p);
                    next.delete(node.path);
                    return next;
                  });
                  setNewFilePath(`${node.path}/`);
                }}
                className="rounded p-0.5 text-[var(--cg-text-muted)] hover:text-[var(--cg-primary)]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            {isOpen && node.children.length > 0 && (
              <div>{renderTreeNodes(node.children, depth + 1)}</div>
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
          style={{ paddingLeft: `${12 + depth * 12}px` }}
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
    <div className="relative mx-auto flex w-full max-w-md flex-col gap-4 pb-6">
      <AmbientProjectBackdrop />

      {/* Top Workspace Header (Screen 06) */}
      <header className="sticky top-0 z-20 -mx-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/90 px-3 pt-3 pb-2 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pb-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/studio"
              aria-label="Back to Project Hub"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-background)] text-[var(--cg-text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-headline truncate text-sm font-bold text-[var(--cg-text)]">
                {detail.project.title}
              </h1>
              <p className="font-code truncate text-[11px] text-[var(--cg-text-muted)]">
                {detail.project.defaultBranch || "main"} · {detail.project.runtime} · v{detail.project.version}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
              {detail.project.status.replace("_", " ")}
            </span>
            <button
              type="button"
              aria-label="Deploy and project settings"
              onClick={() =>
                setSubView((v) => (v === "deploy" ? "none" : "deploy"))
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border ${
                subView === "deploy"
                  ? "border-[var(--cg-primary)] bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                  : "border-[var(--cg-border)] bg-[var(--cg-background)] text-[var(--cg-text)]"
              }`}
            >
              <Rocket className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Workspace 5-Tab Bar: Overview | AI | Files | Terminal | Preview */}
        <nav aria-label="Workspace views" className="grid grid-cols-5 gap-1">
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "ai", label: "AI" },
              { id: "files", label: "Files" },
              { id: "terminal", label: "Terminal" },
              { id: "preview", label: "Preview" },
            ] as const
          ).map((tab) => {
            const active = subView === "none" && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubView("none");
                  setActiveTab(tab.id);
                }}
                className={`rounded-lg py-1.5 text-center font-label text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                    : "text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="relative z-10 flex flex-col gap-4">
        {error && (
          <StatusBanner variant="error" title="Workspace notice" description={error} />
        )}
        {notice && (
          <StatusBanner variant="success" title="Project Hub" description={notice} />
        )}

        {/* Sub-views (Screens 11, Git/Diffs, 12) */}
        {subView === "tests" && (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setSubView("none")}
              className="inline-flex items-center gap-1 self-start font-label text-xs font-semibold text-[var(--cg-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Overview
            </button>
            <TestingDebugPanel
              projectId={detail.project.id}
              runtime={detail.project.runtime}
              tests={tests}
              runnerConfigured={runnerConfigured}
              onRefresh={triggerReload}
              onAskDebugAgent={(instruction) => {
                setSubView("none");
                setActiveTab("ai");
                setSelectedAgent("debugging");
                setAgentPrompt(instruction);
              }}
            />
          </div>
        )}

        {subView === "git" && (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setSubView("none")}
              className="inline-flex items-center gap-1 self-start font-label text-xs font-semibold text-[var(--cg-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Overview
            </button>
            <GitVersionsPanel
              projectId={detail.project.id}
              repoUrl={detail.project.repoUrl}
              defaultBranch={detail.project.defaultBranch}
              versions={versions}
              onRefresh={triggerReload}
            />
          </div>
        )}

        {subView === "deploy" && (
          <DeploySettingsPanel
            projectId={detail.project.id}
            initialTitle={detail.project.title}
            initialDescription={detail.project.description}
            deployments={detail.deployments ?? []}
            onBack={() => setSubView("none")}
            onRefresh={triggerReload}
            onDeleteProject={() => void handleDeleteProject()}
          />
        )}

        {/* TAB 1: OVERVIEW (Screen 06) */}
        {subView === "none" && activeTab === "overview" && (
          <div className="flex flex-col gap-4">
            <article className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-xs font-semibold text-[var(--cg-primary)]">
                  Project Readiness
                </span>
                <span className="font-code text-xs font-semibold tabular-nums text-[var(--cg-text)]">
                  {progressPct}%
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-[var(--cg-progress-track)]"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[var(--cg-primary)] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="font-body text-xs text-[var(--cg-text-muted)]">
                {tasks.length > 0
                  ? `${completedTasks}/${tasks.length} planned tasks completed · `
                  : ""}
                {detail.project.description || "Integrated workspace ready for AI and manual development."}
              </p>
            </article>

            {latestArch && (
              <ArchitectureReviewBanner
                summary={latestArch.summary}
                status={latestArch.status}
                onApprove={() => {
                  void apiFetch(`/api/projects/${detail.project.id}/architecture`, {
                    method: "POST",
                    body: JSON.stringify({
                      action: "approve",
                      architectureId: latestArch.id,
                    }),
                  }).then(() => triggerReload());
                }}
              />
            )}

            {/* AI Agent Activity */}
            <article className="flex flex-col gap-2.5 rounded-2xl bg-[var(--cg-hero-bg)] p-4 text-[var(--cg-hero-text)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-[var(--cg-hero-accent)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  AI Agent Activity
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("ai")}
                  className="font-label text-[11px] font-semibold text-[var(--cg-hero-accent)] hover:underline"
                >
                  Open Agent Chat
                </button>
              </div>
              {(detail.agentTasks ?? []).length === 0 ? (
                <p className="font-body text-xs text-[var(--cg-hero-muted)]">
                  No agent tasks recorded yet. Ask an agent below to build features, write tests, or audit security.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {(detail.agentTasks ?? []).slice(0, 3).map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center gap-2 text-[var(--cg-hero-muted)]"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-[var(--cg-emerald-accent)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        [{t.agentRole}] {t.responseJson?.summary ?? t.promptSummary}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* Workspace Tools 2x2 Grid */}
            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                Workspace Tools
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("files")}
                  className="flex flex-col gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-left hover:border-[var(--cg-primary)]"
                >
                  <div className="flex items-center justify-between">
                    <FolderOpen className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-code text-[11px] tabular-nums text-[var(--cg-text-muted)]">
                      {visibleFileCount} files
                    </span>
                  </div>
                  <span className="font-headline text-sm font-bold text-[var(--cg-text)]">
                    Files & Code
                  </span>
                  <span className="font-body text-xs text-[var(--cg-text-muted)]">
                    Manual editor
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("terminal")}
                  className="flex flex-col gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-left hover:border-[var(--cg-primary)]"
                >
                  <div className="flex items-center justify-between">
                    <TerminalIcon className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-code text-[11px] text-[var(--cg-primary)]">
                      {runnerConfigured ? "ready" : "setup"}
                    </span>
                  </div>
                  <span className="font-headline text-sm font-bold text-[var(--cg-text)]">
                    Terminal
                  </span>
                  <span className="font-body text-xs text-[var(--cg-text-muted)]">
                    Cloud shell
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className="flex flex-col gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-left hover:border-[var(--cg-primary)]"
                >
                  <div className="flex items-center justify-between">
                    <Play className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-code text-[11px] text-[var(--cg-text-muted)]">
                      live
                    </span>
                  </div>
                  <span className="font-headline text-sm font-bold text-[var(--cg-text)]">
                    Live Preview
                  </span>
                  <span className="font-body text-xs text-[var(--cg-text-muted)]">
                    Mobile & web
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSubView("tests")}
                  className="flex flex-col gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-left hover:border-[var(--cg-primary)]"
                >
                  <div className="flex items-center justify-between">
                    <Bug className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span className="font-code text-[11px] tabular-nums text-[var(--cg-text-muted)]">
                      {tests.length} runs{failedTestsCount > 0 ? ` · ${failedTestsCount} fail` : ""}
                    </span>
                  </div>
                  <span className="font-headline text-sm font-bold text-[var(--cg-text)]">
                    Testing & Debug
                  </span>
                  <span className="font-body text-xs text-[var(--cg-text-muted)]">
                    Automated QA
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSubView("git")}
                className="flex items-center justify-between rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-left hover:border-[var(--cg-primary)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <History className="h-4 w-4 shrink-0 text-[var(--cg-primary)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-headline text-sm font-bold text-[var(--cg-text)]">
                      Git & Version History ({versions.length})
                    </p>
                    <p className="font-code truncate text-xs text-[var(--cg-text-muted)]">
                      {latestVersion
                        ? `v${latestVersion.versionNumber}: ${latestVersion.commitMessage}`
                        : "Create snapshots, inspect diffs & push to GitHub"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" aria-hidden="true" />
              </button>
            </section>

            {/* Quick AI Prompt Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveTab("ai");
                void handleRunAgent();
              }}
              className="flex items-center gap-2 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] py-1.5 pl-4 pr-1.5 shadow-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--cg-primary)]" aria-hidden="true" />
              <input
                type="text"
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder="Ask AI to edit code or add a feature..."
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--cg-text)] placeholder:text-[var(--cg-text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={runningAgent || !agentPrompt.trim()}
                aria-label="Run AI prompt"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cg-primary)] text-[var(--cg-on-primary)] disabled:opacity-50"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: AI AGENT CHAT (Screen 07) */}
        {subView === "none" && activeTab === "ai" && (
          <div className="flex flex-col gap-4">
            {/* Agent & Model Controls */}
            <section className="flex flex-col gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {AGENT_OPTIONS.map((a) => (
                  <button
                    key={a.role}
                    type="button"
                    onClick={() => setSelectedAgent(a.role)}
                    className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold ${
                      selectedAgent === a.role
                        ? "bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                        : "border border-[var(--cg-border)] bg-[var(--cg-background)] text-[var(--cg-text-muted)]"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="AI Model Provider"
                  value={selectedProvider}
                  onChange={(e) => setSelectedProvider(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Auto Router (Free-First)</option>
                  {providers.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.displayName} · {p.defaultModelId}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 text-xs text-[var(--cg-text-muted)]">
                  <input
                    type="checkbox"
                    checked={applyAgentFiles}
                    onChange={(e) => setApplyAgentFiles(e.target.checked)}
                  />
                  <span>Write files</span>
                </label>
              </div>
            </section>

            {/* Agent Timeline */}
            <div className="flex flex-col gap-3">
              {(detail.agentTasks ?? []).map((task) => (
                <div key={task.id} className="flex flex-col gap-2">
                  <div className="self-end rounded-2xl rounded-br-sm bg-[var(--cg-primary)] px-3.5 py-2 text-xs text-[var(--cg-on-primary)]">
                    <span className="block font-label text-[10px] uppercase opacity-80">
                      @{task.agentRole}
                    </span>
                    {task.promptSummary}
                  </div>
                  <article className="flex flex-col gap-2 rounded-2xl rounded-bl-sm border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-xs shadow-xs">
                    <p className="font-semibold text-[var(--cg-text)]">
                      {task.responseJson?.summary ?? "Completed task."}
                    </p>
                    {task.responseJson?.analysis && (
                      <p className="text-[var(--cg-text-muted)]">
                        {task.responseJson.analysis}
                      </p>
                    )}
                    {(task.filesTouchedJson?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {task.filesTouchedJson!.map((filePath) => (
                          <button
                            key={filePath}
                            type="button"
                            onClick={() => {
                              setActiveTab("files");
                              void loadFile(filePath);
                            }}
                            className="rounded-lg bg-[var(--cg-mint-glow)] px-2 py-1 font-code text-[11px] font-semibold text-[var(--cg-on-mint)]"
                          >
                            {filePath}
                          </button>
                        ))}
                      </div>
                    )}
                    {(task.responseJson?.recommendedCommands?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {task.responseJson!.recommendedCommands!.map((cmd) => (
                          <button
                            key={cmd}
                            type="button"
                            onClick={() => {
                              setActiveTab("terminal");
                              setTerminalCmd(cmd);
                            }}
                            className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] px-2 py-1 font-code text-[11px] text-[var(--cg-text)]"
                          >
                            $ {cmd}
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                </div>
              ))}
            </div>

            {/* Agent Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleRunAgent();
              }}
              className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 shadow-sm"
            >
              <textarea
                rows={3}
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder={`Instruct ${AGENT_OPTIONS.find((a) => a.role === selectedAgent)?.label ?? "AI Agent"}...`}
                className="w-full resize-none rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2.5 text-xs"
              />
              <button
                type="submit"
                disabled={runningAgent || !agentPrompt.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {runningAgent ? "Agent Running..." : "Run Specialist Agent"}
                </span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: FILES & CODE EDITOR (Screen 08) */}
        {subView === "none" && activeTab === "files" && (
          <div className="flex flex-col gap-3">
            {/* Open File Tabs & Drawer Controls */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1">
                {openTabs.map((tabPath) => {
                  const tabDraft = draftsByPath[tabPath];
                  const isDirty =
                    tabPath === selectedPath
                      ? hasUnsavedChanges
                      : Boolean(tabDraft && tabDraft.content !== tabDraft.saved);
                  return (
                    <div
                      key={tabPath}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-code text-[11px] ${
                        selectedPath === tabPath
                          ? "border-[var(--cg-primary)] bg-[var(--cg-surface)] font-semibold text-[var(--cg-text)]"
                          : "border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void loadFile(tabPath)}
                        className="inline-flex items-center gap-1"
                      >
                        {isDirty && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-[var(--cg-warning)]"
                            aria-label="Unsaved changes"
                          />
                        )}
                        <span>{tabPath.split("/").pop()}</span>
                      </button>
                      {openTabs.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Close tab ${tabPath}`}
                          onClick={() => {
                            const remaining = openTabs.filter((t) => t !== tabPath);
                            setOpenTabs(remaining);
                            if (selectedPath === tabPath && remaining[0]) {
                              void loadFile(remaining[0]);
                            }
                          }}
                          className="rounded p-0.5 opacity-60 hover:opacity-100"
                        >
                          <X className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setTreeOpen((v) => !v)}
                className="shrink-0 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-primary)]"
              >
                {treeOpen ? "Hide Tree" : `Tree (${visibleFileCount})`}
              </button>
            </div>

            {treeOpen && (
              <section className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cg-text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={fileSearch}
                      onChange={(e) => setFileSearch(e.target.value)}
                      placeholder="Filter files..."
                      className="w-full rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] py-1.5 pl-8 pr-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFolderInput((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--cg-border)] px-2.5 py-1.5 font-label text-xs font-semibold text-[var(--cg-primary)]"
                  >
                    <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Folder
                  </button>
                </div>

                {showFolderInput && (
                  <form onSubmit={handleCreateFolder} className="flex gap-1.5">
                    <input
                      type="text"
                      value={newFolderPath}
                      onChange={(e) => setNewFolderPath(e.target.value)}
                      placeholder="src/routes"
                      className="flex-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1 font-code text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[var(--cg-primary)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                    >
                      Create
                    </button>
                  </form>
                )}

                <div className="max-h-56 overflow-y-auto">
                  {fileTree.length === 0 ? (
                    <p className="p-2 text-xs text-[var(--cg-text-muted)]">
                      No matching files.
                    </p>
                  ) : (
                    renderTreeNodes(fileTree)
                  )}
                </div>

                <form
                  onSubmit={handleCreateFile}
                  className="flex gap-1.5 border-t border-[var(--cg-border)] pt-2"
                >
                  <input
                    type="text"
                    value={newFilePath}
                    onChange={(e) => setNewFilePath(e.target.value)}
                    placeholder="src/utils.js"
                    aria-label="New file path"
                    className="min-w-0 flex-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1.5 font-code text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="Add file"
                    className="rounded-lg bg-[var(--cg-primary)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                  >
                    + File
                  </button>
                </form>
              </section>
            )}

            {/* Mobile Code Editor */}
            {selectedPath ? (
              <section className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="font-code truncate font-semibold text-[var(--cg-text)]">
                      {selectedPath}
                    </span>
                    <button
                      type="button"
                      aria-label={`Rename ${selectedPath}`}
                      onClick={() => {
                        setRenamingPath(selectedPath);
                        setRenameTarget(selectedPath);
                      }}
                      className="shrink-0 rounded p-1 text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)] hover:text-[var(--cg-primary)]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <span
                    className={`shrink-0 font-label text-[11px] font-semibold ${
                      hasUnsavedChanges
                        ? "text-[var(--cg-warning)]"
                        : "text-[var(--cg-primary)]"
                    }`}
                  >
                    {hasUnsavedChanges ? "● Unsaved" : "Saved • Cloud"}
                  </span>
                </div>

                {renamingPath === selectedPath && (
                  <form
                    onSubmit={(e) => void handleRenameFile(e)}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--cg-primary)]/40 bg-[var(--cg-surface)] p-2"
                  >
                    <input
                      type="text"
                      value={renameTarget}
                      onChange={(e) => setRenameTarget(e.target.value)}
                      aria-label="New file path for rename"
                      className="min-w-0 flex-1 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1 font-code text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[var(--cg-primary)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingPath(null)}
                      className="rounded-lg border border-[var(--cg-border)] px-2 py-1 font-label text-xs text-[var(--cg-text-muted)]"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                <MobileSyntaxCodeEditor
                  filePath={selectedPath}
                  value={fileContent}
                  savedValue={savedContent}
                  onChange={(nextVal) => {
                    setFileContent(nextVal);
                    setDraftsByPath((prev) => ({
                      ...prev,
                      [selectedPath]: {
                        content: nextVal,
                        saved: savedContent,
                      },
                    }));
                  }}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={savingFile}
                    onClick={() => void handleSaveFile()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2.5 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingFile ? "Saving..." : "Save File"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("ai");
                      setAgentPrompt(`Improve or update ${selectedPath}: `);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-4 py-2.5 font-label text-xs font-semibold text-[var(--cg-text)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--cg-primary)]" aria-hidden="true" />
                    <span>AI Edit File</span>
                  </button>
                </div>
              </section>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--cg-border)] p-6 text-center text-xs text-[var(--cg-text-muted)]">
                Select or create a file to start editing.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TERMINAL & EXECUTION (Screen 09) */}
        {subView === "none" && activeTab === "terminal" && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    runnerConfigured
                      ? "bg-[var(--cg-success)]"
                      : "bg-[var(--cg-warning)]"
                  }`}
                />
                <span className="font-code text-xs font-semibold text-[var(--cg-text)]">
                  {runnerConfigured
                    ? `Isolated Sandbox (${detail.executionCapabilities?.providerKind})`
                    : "Sandbox Runner Unconfigured"}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setClearedLogIds(new Set((detail.logs ?? []).map((l) => l.id)))
                }
                className="rounded-lg border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-semibold text-[var(--cg-text-muted)]"
              >
                Clear
              </button>
            </div>

            {/* Quick Command Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(detail.project.runtime === "python312"
                ? ["python3 main.py", "python3 -m pytest -q", "python3 --version"]
                : ["node src/index.js", "npm test", "node -v"]
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void handleRunTerminal(chip)}
                  className="shrink-0 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1 font-code text-xs text-[var(--cg-text)]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Logs Window */}
            <div className="flex min-h-[240px] flex-col gap-2 rounded-2xl bg-[var(--cg-code-background)] p-3.5 font-code text-xs text-[var(--cg-code-text)]">
              {logs.length === 0 ? (
                <p className="opacity-60">
                  {runnerConfigured
                    ? "Enter a command below to run in your isolated project container."
                    : "Configure EXECUTION_RUNNER_URL or E2B_API_KEY to enable live isolated terminal commands."}
                </p>
              ) : (
                [...logs].reverse().map((log) => (
                  <div key={log.id} className="space-y-0.5">
                    <div className="opacity-60">$ {log.command}</div>
                    <pre
                      className={`whitespace-pre-wrap break-words ${
                        log.stream === "stderr" ? "text-red-300" : "text-emerald-200"
                      }`}
                    >
                      {log.content}
                    </pre>
                  </div>
                ))
              )}
            </div>

            {/* Command Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleRunTerminal();
              }}
              className="flex items-center gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2"
            >
              <span className="font-code text-xs font-bold text-[var(--cg-primary)]">
                $
              </span>
              <input
                type="text"
                value={terminalCmd}
                onChange={(e) => setTerminalCmd(e.target.value)}
                placeholder="Enter cloud shell command..."
                className="min-w-0 flex-1 bg-transparent font-code text-xs text-[var(--cg-text)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={terminalBusy || !terminalCmd.trim()}
                className="rounded-xl bg-[var(--cg-primary)] px-3.5 py-1.5 font-label text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
              >
                {terminalBusy ? "..." : "Run"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: LIVE PREVIEW (Screen 10) */}
        {subView === "none" && activeTab === "preview" && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--cg-success)]" aria-hidden="true" />
                <span className="font-code truncate text-xs text-[var(--cg-text)]">
                  {previewData?.previewUrl || `${detail.project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.campusgrow.preview`}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Refresh preview"
                  onClick={() => void loadPreview()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--cg-border)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {previewData?.previewUrl && (
                  <a
                    href={previewData.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open external preview"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--cg-border)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div className="inline-flex self-start rounded-xl bg-[var(--cg-surface-muted)] p-1">
              {(["mobile", "tablet", "web"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewFrame(mode)}
                  className={`rounded-lg px-3 py-1 font-label text-xs font-semibold capitalize ${
                    previewFrame === mode
                      ? "bg-[var(--cg-surface)] text-[var(--cg-text)] shadow-xs"
                      : "text-[var(--cg-text-muted)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {previewLoading || previewData === null ? (
              <StatusBanner variant="loading" title="Loading workspace preview..." />
            ) : previewData?.mode === "static_bundle" && previewData.srcDoc ? (
              <div className="flex justify-center rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] p-2">
                <iframe
                  title={`${detail.project.title} Preview`}
                  sandbox="allow-scripts"
                  srcDoc={previewData.srcDoc}
                  className={`h-[440px] rounded-xl border border-[var(--cg-border)] bg-white ${
                    previewFrame === "mobile"
                      ? "w-[360px]"
                      : previewFrame === "tablet"
                        ? "w-[410px]"
                        : "w-full"
                  }`}
                />
              </div>
            ) : previewData?.mode === "live_runner" && previewData.previewUrl ? (
              <div className="flex justify-center rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] p-2">
                <iframe
                  title={`${detail.project.title} Live Runner`}
                  src={previewData.previewUrl}
                  className="h-[440px] w-full rounded-xl border border-[var(--cg-border)] bg-white"
                />
              </div>
            ) : (
              <article className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 text-center">
                <p className="font-headline text-sm font-bold text-[var(--cg-text)]">
                  Preview Status
                </p>
                <p className="font-body text-xs text-[var(--cg-text-muted)]">
                  {previewData?.message ?? "No live preview endpoint available yet."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("ai");
                    setSelectedAgent("frontend_developer");
                    setAgentPrompt(
                      "Create an interactive index.html, styles.css, and app.js preview for this project.",
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cg-primary)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-primary)]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Generate Preview UI with AI</span>
                </button>
              </article>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md">
          <StatusBanner variant="loading" title="Loading Project Hub..." />
        </div>
      }
    >
      <ProjectWorkspaceContent />
    </Suspense>
  );
}

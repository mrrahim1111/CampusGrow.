"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  Layers,
  Plus,
  RefreshCw,
  Server,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

interface StackTech {
  id: string;
  label: string;
  category: string;
  executionRuntime: "node22" | "python312" | "custom";
  capability: "sandbox_direct" | "static_browser_preview" | "runner_required";
  notes: string;
}

interface ArchitectureDraft {
  id: string;
  version: number;
  summary: string;
  stackRecommendationsJson: Array<{
    category: string;
    choice: string;
    reason: string;
  }> | null;
  folderStructureJson: string[] | null;
  databaseSchemaSummary: string;
  apiEndpointsJson: Array<{ method: string; path: string; purpose: string }> | null;
  dependenciesJson: string[] | null;
  status: string;
}

const EXAMPLE_IDEAS = [
  {
    label: "Research Summarizer",
    title: "ScholarBrief AI",
    prompt: "AI research paper summarizer with citation graph, PDF upload, and topic notes.",
  },
  {
    label: "Campus Marketplace",
    title: "DormSwap Hub",
    prompt: "Campus marketplace for textbooks and lab kits with student verification and messaging.",
  },
  {
    label: "Shuttle Tracker",
    title: "CampusRide Dispatch",
    prompt: "Real-time campus shuttle & student carpool tracker with live ETAs and route alerts.",
  },
];

const FEATURE_CHIPS = [
  "Authentication",
  "REST APIs",
  "Database Persistence",
  "AI Assistant",
  "Automated Tests",
  "Live Preview UI",
];

const PLATFORMS = [
  { id: "Web", label: "Web", icon: Globe },
  { id: "Android", label: "Android", icon: Smartphone },
  { id: "iOS", label: "iOS", icon: Smartphone },
  { id: "API / Backend", label: "API / Backend", icon: Server },
  { id: "Desktop", label: "Desktop", icon: Layers },
  { id: "Cross-platform", label: "Cross-platform", icon: Cpu },
];

const CATEGORY_LABELS: Record<string, string> = {
  frontend: "Frontend",
  mobile: "Mobile",
  backend: "Backend",
  languages: "Languages",
  databases: "Databases",
  ai_ml: "AI / ML",
  desktop: "Desktop",
  game: "Game Dev",
  devops: "DevOps",
};

export function ProjectCreationWizard(props: {
  initialPrompt?: string;
  onCancel: () => void;
  onCreated: (projectId: string) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [creationMode, setCreationMode] = useState<"ai" | "template" | "manual">("ai");
  const [ideaPrompt, setIdeaPrompt] = useState(props.initialPrompt ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  // Step 2: Requirements
  const [features, setFeatures] = useState<string[]>([
    "REST APIs",
    "Automated Tests",
  ]);
  const [customReq, setCustomReq] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["Web"]);
  const [complexity, setComplexity] = useState<"MVP" | "Standard" | "Production">("Standard");

  // Step 3: Stack
  const [byCategory, setByCategory] = useState<Record<string, StackTech[]>>({});
  const [runnerConfigured, setRunnerConfigured] = useState(false);
  const [selectedTechs, setSelectedTechs] = useState<string[]>([
    "React",
    "Node.js",
    "JavaScript",
  ]);
  const [customTech, setCustomTech] = useState("");

  // Step 4: Project + AI Architecture
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [architecture, setArchitecture] = useState<ArchitectureDraft | null>(null);
  const [clarifications, setClarifications] = useState<string[]>([]);
  const [archNotice, setArchNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{
      byCategory: Record<string, StackTech[]>;
      executionCapabilities: { configured: boolean };
    }>("/api/projects/stacks")
      .then((res) => {
        if (!active) return;
        setByCategory(res.byCategory);
        setRunnerConfigured(res.executionCapabilities.configured);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function toggleItem(list: string[], setter: (v: string[]) => void, item: string) {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  function addCustomTech() {
    const cleaned = customTech.trim();
    if (!cleaned || selectedTechs.includes(cleaned)) return;
    setSelectedTechs((prev) => [...prev, cleaned]);
    setCustomTech("");
  }

  function categorizeSelectedStack() {
    const langs: string[] = [];
    const frameworks: string[] = [];
    const dbs: string[] = [];
    const ai: string[] = [];

    for (const [cat, items] of Object.entries(byCategory)) {
      for (const t of items) {
        if (!selectedTechs.includes(t.label)) continue;
        if (cat === "languages") langs.push(t.label);
        else if (cat === "databases") dbs.push(t.label);
        else if (cat === "ai_ml") ai.push(t.label);
        else frameworks.push(t.label);
      }
    }
    for (const t of selectedTechs) {
      if (!langs.includes(t) && !dbs.includes(t) && !ai.includes(t) && !frameworks.includes(t)) {
        frameworks.push(t);
      }
    }
    return {
      languages: langs.length > 0 ? langs : ["JavaScript"],
      frameworks,
      databases: dbs,
      aiIntegrations: ai,
    };
  }

  async function handleCreateAndPlanArchitecture() {
    setError(null);
    setArchNotice(null);
    setSubmitting(true);
    try {
      const categorized = categorizeSelectedStack();
      const functionalReqs = [
        ...features,
        ...(customReq.trim() ? [customReq.trim()] : []),
        `Complexity: ${complexity}`,
      ];

      let projectId = createdProjectId;
      if (!projectId) {
        const res = await apiFetch<{ project: { id: string } }>("/api/projects", {
          method: "POST",
          body: JSON.stringify({
            title: title.trim() || "CampusGrow App",
            description: description.trim() || ideaPrompt.trim().slice(0, 220),
            ideaSummary: ideaPrompt.trim() || description.trim() || title.trim(),
            targetPlatforms: platforms.length > 0 ? platforms : ["Web"],
            ...categorized,
            functionalRequirements: functionalReqs,
            creationMode,
          }),
        });
        projectId = res.project.id;
        setCreatedProjectId(projectId);
      }

      if (creationMode === "manual") {
        props.onCreated(projectId);
        return;
      }

      setStep(4);
      try {
        const archRes = await apiFetch<{
          architecture: ArchitectureDraft;
          providerSlug: string;
          modelId: string;
          clarificationQuestions?: string[];
        }>(`/api/projects/${projectId}/architecture`, {
          method: "POST",
          body: JSON.stringify({ action: "generate" }),
        });
        setArchitecture(archRes.architecture);
        setClarifications(archRes.clarificationQuestions ?? []);
        setArchNotice(
          `Planned via ${archRes.providerSlug} (${archRes.modelId})`,
        );
      } catch (archErr) {
        setArchNotice(
          archErr instanceof Error
            ? `Workspace created. AI architecture skipped: ${archErr.message}`
            : "Workspace created. AI planner unavailable right now.",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApproveAndOpen() {
    if (!createdProjectId) return;
    setSubmitting(true);
    try {
      if (architecture?.id) {
        await apiFetch(`/api/projects/${createdProjectId}/architecture`, {
          method: "POST",
          body: JSON.stringify({
            action: "approve",
            architectureId: architecture.id,
          }),
        });
      }
      props.onCreated(createdProjectId);
    } catch {
      props.onCreated(createdProjectId);
    } finally {
      setSubmitting(false);
    }
  }

  const allTechs = Object.values(byCategory).flat();
  const hasRunnerOnlyTech = selectedTechs.some((label) => {
    const match = allTechs.find((t) => t.label === label);
    return match?.capability === "runner_required";
  });

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: "Create New Project",
    2: "Project Requirements",
    3: "Technology Stack",
    4: "AI Architecture",
  };

  return (
    <div className="flex flex-col gap-5 pb-28">
      {/* Screen Header */}
      <header className="flex items-center justify-between gap-2 border-b border-[var(--cg-border)] pb-3">
        <button
          type="button"
          onClick={() => {
            if (step === 1) props.onCancel();
            else setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
          }}
          aria-label="Back"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
          {stepTitles[step]}
        </h2>
        <span className="font-label text-xs font-semibold tabular-nums text-[var(--cg-text-muted)]">
          Step {step}/4
        </span>
      </header>

      {error && (
        <StatusBanner variant="error" title="Project error" description={error} />
      )}

      {/* STEP 1: Screen 02 - Create New Project */}
      {step === 1 && (
        <div className="flex flex-col gap-5">
          <div
            role="tablist"
            aria-label="Creation method"
            className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--cg-surface-muted)] p-1"
          >
            {(
              [
                { id: "ai", label: "Build with AI", icon: Sparkles },
                { id: "template", label: "Template", icon: Layers },
                { id: "manual", label: "Manual", icon: Cpu },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = creationMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCreationMode(m.id)}
                  className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 font-label text-xs font-semibold transition-all ${
                    active
                      ? "bg-[var(--cg-surface)] text-[var(--cg-primary)] shadow-xs"
                      : "text-[var(--cg-text-muted)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wizard-idea-prompt"
                className="font-headline text-sm font-bold text-[var(--cg-text)]"
              >
                What are we building?
              </label>
              <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-on-mint)]">
                {creationMode === "ai" ? "AI Primary" : creationMode}
              </span>
            </div>
            <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 shadow-xs focus-within:border-[var(--cg-primary)]">
              <textarea
                id="wizard-idea-prompt"
                rows={4}
                value={ideaPrompt}
                onChange={(e) => setIdeaPrompt(e.target.value)}
                placeholder="Describe the app, user roles, workflows, APIs, or database requirements..."
                className="w-full resize-none border-0 bg-transparent p-0 text-sm text-[var(--cg-text)] placeholder:text-[var(--cg-text-muted)] focus:outline-none"
              />
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-[var(--cg-text-muted)]">
              Example ideas
            </span>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_IDEAS.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  onClick={() => {
                    setIdeaPrompt(idea.prompt);
                    if (!title.trim()) setTitle(idea.title);
                  }}
                  className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-text)] hover:border-[var(--cg-primary)]"
                >
                  {idea.label}
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[var(--cg-text)]">
                Project Name
              </span>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CampusRide Dispatch"
                className="min-h-[44px] w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-sm text-[var(--cg-text)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[var(--cg-text)]">
                Short Description
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Real-time campus shuttle & carpool coordination hub"
                className="min-h-[44px] w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-sm text-[var(--cg-text)]"
              />
            </label>
          </section>

          <button
            type="button"
            disabled={!title.trim() || title.trim().length < 2}
            onClick={() => setStep(2)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cg-primary)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm disabled:opacity-50"
          >
            <span>Continue to Requirements</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* STEP 2: Screen 03 - Project Requirements */}
      {step === 2 && (
        <div className="flex flex-col gap-5">
          <article className="flex flex-col gap-1 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
            <span className="font-label text-[11px] font-semibold text-[var(--cg-primary)]">
              Project Summary
            </span>
            <h3 className="font-headline text-base font-bold text-[var(--cg-text)]">
              {title}
            </h3>
            <p className="font-body text-xs text-[var(--cg-text-muted)]">
              {ideaPrompt || description || "Custom software project"}
            </p>
          </article>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-[var(--cg-text)]">
              Additional Requirements
            </span>
            <input
              type="text"
              value={customReq}
              onChange={(e) => setCustomReq(e.target.value)}
              placeholder="e.g. Must support JWT auth and CSV export"
              className="min-h-[44px] w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-sm text-[var(--cg-text)]"
            />
          </label>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-sm font-bold text-[var(--cg-text)]">
                Core Features
              </h3>
              <span className="font-label text-xs font-semibold text-[var(--cg-primary)]">
                {features.length} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {FEATURE_CHIPS.map((feat) => {
                const active = features.includes(feat);
                return (
                  <button
                    key={feat}
                    type="button"
                    onClick={() => toggleItem(features, setFeatures, feat)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-label text-xs font-semibold ${
                      active
                        ? "border-[var(--cg-primary)] bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                        : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
                    }`}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{feat}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-[var(--cg-text)]">
              Target Platforms
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {PLATFORMS.map((plat) => {
                const Icon = plat.icon;
                const active = platforms.includes(plat.id);
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => toggleItem(platforms, setPlatforms, plat.id)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-2xl border px-3 py-2 font-label text-xs font-semibold ${
                      active
                        ? "border-[var(--cg-primary)] bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                        : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{plat.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-[var(--cg-text)]">
              Project Complexity
            </h3>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--cg-surface-muted)] p-1">
              {(["MVP", "Standard", "Production"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setComplexity(tier)}
                  className={`min-h-[40px] rounded-xl font-label text-xs font-semibold ${
                    complexity === tier
                      ? "bg-[var(--cg-surface)] text-[var(--cg-primary)] shadow-xs"
                      : "text-[var(--cg-text-muted)]"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </section>

          <button
            type="button"
            onClick={() => setStep(3)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cg-primary)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm"
          >
            <span>Continue to Technology Stack</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* STEP 3: Screen 04 - Technology Stack */}
      {step === 3 && (
        <div className="flex flex-col gap-4">
          {hasRunnerOnlyTech && !runnerConfigured && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-[var(--cg-warning)]/40 bg-[var(--cg-surface)] p-3.5 text-xs text-[var(--cg-text)]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cg-warning)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Runtime Capability Notice</p>
                <p className="mt-0.5 text-[var(--cg-text-muted)]">
                  Some selected frameworks scaffold source files here cleanly, while full container builds require connecting an isolated runner (`EXECUTION_RUNNER_URL` or `E2B_API_KEY`).
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customTech}
              onChange={(e) => setCustomTech(e.target.value)}
              placeholder="Add custom library (e.g. Prisma, Redis)"
              className="min-h-[42px] flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 text-xs text-[var(--cg-text)]"
            />
            <button
              type="button"
              onClick={addCustomTech}
              className="min-h-[42px] rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 font-label text-xs font-semibold text-[var(--cg-primary)]"
            >
              Add
            </button>
          </div>

          <div className="flex flex-col gap-4">
            {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
              const techs = byCategory[catKey] ?? [];
              if (techs.length === 0) return null;
              return (
                <div key={catKey} className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                    {catLabel}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {techs.map((tech) => {
                      const active = selectedTechs.includes(tech.label);
                      return (
                        <button
                          key={tech.id}
                          type="button"
                          onClick={() =>
                            toggleItem(selectedTechs, setSelectedTechs, tech.label)
                          }
                          title={tech.notes}
                          className={`rounded-full border px-3 py-1.5 font-label text-xs font-semibold transition-colors ${
                            active
                              ? "border-[var(--cg-primary)] bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                              : "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
                          }`}
                        >
                          {tech.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3 text-xs text-[var(--cg-text-muted)]">
            Selected ({selectedTechs.length}):{" "}
            <span className="font-semibold text-[var(--cg-text)]">
              {selectedTechs.join(", ") || "None"}
            </span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleCreateAndPlanArchitecture()}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cg-primary)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? "Creating & Planning..."
                : creationMode === "manual"
                  ? "Create Manual Workspace"
                  : "Generate Architecture Blueprint"}
            </span>
          </button>
        </div>
      )}

      {/* STEP 4: Screen 05 - AI Architecture Planner */}
      {step === 4 && (
        <div className="flex flex-col gap-4">
          {archNotice && (
            <StatusBanner variant="info" title="Architecture status" description={archNotice} />
          )}

          {submitting && !architecture ? (
            <StatusBanner
              variant="loading"
              title="Generating architecture blueprint..."
              description="Software Architect Agent is planning layers, folder structure, and API contracts."
            />
          ) : architecture ? (
            <>
              <article className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-xs font-semibold text-[var(--cg-primary)]">
                    Blueprint Ready · v{architecture.version}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleCreateAndPlanArchitecture()}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 font-label text-[11px] font-semibold text-[var(--cg-text)]"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Regenerate
                  </button>
                </div>
                <h3 className="font-headline text-lg font-bold text-[var(--cg-text)]">
                  {title}
                </h3>
                <p className="font-body text-xs text-[var(--cg-text-muted)]">
                  {architecture.summary}
                </p>
              </article>

              {(architecture.stackRecommendationsJson?.length ?? 0) > 0 && (
                <section className="flex flex-col gap-2">
                  <h3 className="font-headline text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                    Layer Decisions
                  </h3>
                  <div className="divide-y divide-[var(--cg-border)] rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]">
                    {architecture.stackRecommendationsJson!.map((rec, idx) => (
                      <div key={idx} className="p-3.5">
                        <p className="font-label text-xs font-semibold text-[var(--cg-text)]">
                          {rec.category}: {rec.choice}
                        </p>
                        <p className="mt-0.5 font-body text-xs text-[var(--cg-text-muted)]">
                          {rec.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {architecture.databaseSchemaSummary && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
                  <Database
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cg-primary)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-label text-xs font-semibold text-[var(--cg-text)]">
                      Database Schema Plan
                    </p>
                    <p className="mt-0.5 font-body text-xs text-[var(--cg-text-muted)]">
                      {architecture.databaseSchemaSummary}
                    </p>
                  </div>
                </div>
              )}

              {(architecture.folderStructureJson?.length ?? 0) > 0 && (
                <section className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
                    Folder Structure
                  </h3>
                  <pre className="overflow-x-auto rounded-2xl bg-[var(--cg-code-background)] p-3.5 font-code text-xs leading-relaxed text-[var(--cg-code-text)]">
                    {architecture.folderStructureJson!.join("\n")}
                  </pre>
                </section>
              )}

              {clarifications.length > 0 && (
                <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] p-3.5">
                  <p className="font-label text-xs font-semibold text-[var(--cg-text)]">
                    Clarification Notes
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-[var(--cg-text-muted)]">
                    {clarifications.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : null}

          <button
            type="button"
            disabled={submitting || !createdProjectId}
            onClick={() => void handleApproveAndOpen()}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cg-primary)] px-5 py-3 font-label text-sm font-semibold text-[var(--cg-on-primary)] shadow-sm"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Approve & Open Workspace</span>
          </button>
        </div>
      )}
    </div>
  );
}

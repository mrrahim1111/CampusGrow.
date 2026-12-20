"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Plus, Shield } from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { AdminGeminiContentCard } from "@/components/learning/admin-gemini-studio";
import { AdminProvidersCard } from "@/components/project-hub/admin-providers-card";
import { apiFetch } from "@/lib/api-client";

interface AdminOverviewResponse {
  stats: {
    domainsCount: number;
    categoriesCount: number;
    rolesCount: number;
    rolesWithCompleteProfiles: number;
    rolesWithFiveLevelCurricula: number;
    coursesCount: number;
    lessonsCount: number;
    projectsCount: number;
    assessmentsCount: number;
    curriculaCount: number;
    rolesAwaitingResearch: number;
    rolesAwaitingReview: number;
  };
  domains: Array<{ id: string; slug: string; name: string }>;
  roles: Array<{ id: string; slug: string; title: string }>;
  curricula: Array<{
    id: string;
    title: string;
    status: string;
    version: number;
  }>;
  generationJobs: Array<{
    id: string;
    status: string;
    modelName: string;
    errorMessage: string | null;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Create Role form
  const [domainSlug, setDomainSlug] = useState(
    "software-development-engineering",
  );
  const [roleSlug, setRoleSlug] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [roleSummary, setRoleSummary] = useState("");

  // Ollama Generator
  const [genRoleSlug, setGenRoleSlug] = useState("full-stack-developer");
  const [generating, setGenerating] = useState(false);

  async function refresh() {
    const res = await apiFetch<AdminOverviewResponse>("/api/admin/overview");
    setData(res);
  }

  useEffect(() => {
    let active = true;
    apiFetch<AdminOverviewResponse>("/api/admin/overview")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Administrator access required.",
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

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    try {
      await apiFetch("/api/admin/roles", {
        method: "POST",
        body: JSON.stringify({
          domainSlug,
          slug: roleSlug,
          title: roleTitle,
          family: domainSlug,
          summary: roleSummary,
          dayToDay: roleSummary,
        }),
      });
      setRoleSlug("");
      setRoleTitle("");
      setRoleSummary("");
      setActionMsg("Career role created (draft).");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create role.");
    }
  }

  async function handleGenerateDraft(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    setGenerating(true);
    try {
      await apiFetch("/api/admin/curricula/generate", {
        method: "POST",
        body: JSON.stringify({ roleSlug: genRoleSlug }),
      });
      setActionMsg("Draft curriculum generated via Ollama (awaiting review).");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ollama curriculum generator unavailable.",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleTransitionStatus(
    curriculumId: string,
    status: "under_review" | "approved" | "published" | "archived",
  ) {
    setError(null);
    setActionMsg(null);
    try {
      await apiFetch(`/api/admin/curricula/${curriculumId}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setActionMsg(`Curriculum status updated to ${status.replace("_", " ")}.`);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update curriculum status.",
      );
    }
  }

  if (loading) {
    return (
      <StatusBanner variant="loading" title="Checking admin authorization..." />
    );
  }

  if (!data) {
    return (
      <StatusBanner
        variant="error"
        title="Restricted Administration Area"
        description={
          error ?? "This console is restricted to CampusGrow administrators."
        }
      />
    );
  }

  const coverageCards = [
    { label: "Domains", value: data.stats.domainsCount },
    { label: "Categories", value: data.stats.categoriesCount },
    { label: "Total Roles", value: data.stats.rolesCount },
    { label: "Complete Profiles", value: data.stats.rolesWithCompleteProfiles },
    {
      label: "5-Level Curricula",
      value: data.stats.rolesWithFiveLevelCurricula,
    },
    { label: "Reusable Courses", value: data.stats.coursesCount },
    { label: "Lessons", value: data.stats.lessonsCount },
    { label: "Projects", value: data.stats.projectsCount },
    { label: "Assessments", value: data.stats.assessmentsCount },
    { label: "Awaiting Research", value: data.stats.rolesAwaitingResearch },
    { label: "Awaiting Review", value: data.stats.rolesAwaitingReview },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-[var(--cg-primary)]" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
            Curriculum Administration & Coverage
          </p>
          <h1 className="text-2xl font-semibold">
            Taxonomy, Reusable Courses & Ollama Drafts
          </h1>
        </div>
      </div>

      {error && (
        <StatusBanner variant="error" title="Admin notice" description={error} />
      )}
      {actionMsg && <StatusBanner variant="success" title={actionMsg} />}

      <section className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {coverageCards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4"
          >
            <p className="text-xs text-[var(--cg-text-muted)]">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold">{c.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateRole}
          className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Plus className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
            Add New Career Role
          </h2>
          <select
            value={domainSlug}
            onChange={(e) => setDomainSlug(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
          >
            {data.domains.map((d) => (
              <option key={d.id} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Role slug (e.g., rust-systems-engineer)"
            value={roleSlug}
            onChange={(e) => setRoleSlug(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Role title"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
          />
          <textarea
            required
            minLength={10}
            rows={2}
            placeholder="Role summary & day-to-day responsibilities"
            value={roleSummary}
            onChange={(e) => setRoleSummary(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)]"
          >
            Create Role
          </button>
        </form>

        <form
          onSubmit={handleGenerateDraft}
          className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Cpu className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
            AI Curriculum Generator (Gemini Primary / Ollama Fallback)
          </h2>
          <p className="text-xs text-[var(--cg-text-muted)]">
            Generates a staged 5-level curriculum draft via Gemini API (falling back to Ollama if Gemini is unset). Published curricula stay active cleanly.
          </p>
          <select
            value={genRoleSlug}
            onChange={(e) => setGenRoleSlug(e.target.value)}
            className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
          >
            {data.roles.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={generating}
            className="rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)] disabled:opacity-60"
          >
            {generating ? "Generating Draft..." : "Generate 5-Level Draft"}
          </button>
        </form>
      </div>

      <section className="rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
        <h2 className="text-base font-semibold">
          Curricula Review & Lifecycle Queue
        </h2>
        <div className="mt-4 space-y-2 text-sm">
          {data.curricula.slice(0, 20).map((cur) => (
            <div
              key={cur.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-4 py-2.5"
            >
              <div>
                <span className="font-medium">{cur.title}</span>
                <span className="ml-2 text-xs capitalize text-[var(--cg-text-muted)]">
                  v{cur.version} · {cur.status.replace("_", " ")}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {cur.status === "draft" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTransitionStatus(cur.id, "under_review")
                    }
                    className="rounded-lg border border-[var(--cg-border)] px-2.5 py-1 text-xs"
                  >
                    Send to Review
                  </button>
                )}
                {cur.status === "under_review" && (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(cur.id, "approved")}
                    className="rounded-lg border border-[var(--cg-border)] px-2.5 py-1 text-xs"
                  >
                    Approve
                  </button>
                )}
                {cur.status !== "published" ? (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(cur.id, "published")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--cg-primary)] px-3 py-1 text-xs font-medium text-[var(--cg-on-primary)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Publish
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[var(--cg-success)]">
                    Published
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <AdminGeminiContentCard />

      <AdminProvidersCard />
    </div>
  );
}

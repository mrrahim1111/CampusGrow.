"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GitCompare,
  Route,
  Search,
  Sparkles,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";

interface DomainItem {
  id: string;
  slug: string;
  name: string;
  description: string;
}

interface RoleListItem {
  id: string;
  slug: string;
  title: string;
  family: string;
  subcategory?: string;
  aliasesJson?: string[] | null;
  summary: string;
  difficulty: string;
  estimatedWeeks: number;
  domain: { slug: string; name: string } | null;
  skills: Array<{ slug: string; name: string; importance: string }>;
}

interface CompareProfile {
  role: {
    slug: string;
    title: string;
    difficulty: string;
    estimatedWeeks: number;
    languagesJson: string[] | null;
    frameworksJson: string[] | null;
    skills: Array<{ name: string }>;
  };
  curriculum: {
    levels: Array<{ levelNumber: number; title: string; courses: Array<{ title: string }> }>;
  } | null;
}

interface RoadmapActive {
  roleSlug: string;
  roleTitle: string;
}

interface SkillHighlight {
  id: string;
  name: string;
  proficiency: string;
  evidenceScore: number;
}

export default function CareersExplorerPage() {
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [roles, setRoles] = useState<RoleListItem[]>([]);
  const [activeRoadmap, setActiveRoadmap] = useState<RoadmapActive | null>(null);
  const [activeRoleHero, setActiveRoleHero] = useState<RoleListItem | null>(null);
  const [topSkills, setTopSkills] = useState<SkillHighlight[]>([]);
  const [selectedDomain, setSelectedDomain] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [comparisons, setComparisons] = useState<CompareProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ roadmap: RoadmapActive | null }>("/api/roadmap").catch(() => null),
      apiFetch<{ skills: SkillHighlight[] }>("/api/skills").catch(() => null),
    ]).then(async ([roadRes, skillRes]) => {
      if (!active) return;
      if (roadRes?.roadmap) {
        setActiveRoadmap(roadRes.roadmap);
        const detail = await apiFetch<{ role: RoleListItem }>(
          `/api/careers/${encodeURIComponent(roadRes.roadmap.roleSlug)}`,
        ).catch(() => null);
        if (active && detail?.role) {
          setActiveRoleHero(detail.role);
        }
      }
      if (skillRes?.skills) setTopSkills(skillRes.skills.slice(0, 3));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "12");
    if (selectedDomain !== "all") params.set("domain", selectedDomain);
    if (query.trim()) params.set("q", query.trim());

    apiFetch<{
      domains: DomainItem[];
      roles: RoleListItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/careers?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setDomains(res.domains);
        setRoles(res.roles);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Sign in to explore careers.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, selectedDomain, query]);

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  async function runCompare() {
    if (compareSlugs.length < 2) return;
    setError(null);
    try {
      const res = await apiFetch<{ comparisons: CompareProfile[] }>(
        `/api/careers/compare?slugs=${encodeURIComponent(compareSlugs.join(","))}`,
      );
      setComparisons(res.comparisons);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not compare career roles.",
      );
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading Career Explorer..." />
      </div>
    );
  }

  const featuredRole =
    activeRoleHero ??
    roles.find((r) => r.slug === activeRoadmap?.roleSlug) ??
    roles[0] ??
    null;
  const isShowingActiveTrack = Boolean(
    featuredRole && activeRoadmap && featuredRole.slug === activeRoadmap.roleSlug,
  );

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      {/* Contextual Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to Home Dashboard"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="font-headline text-lg font-bold text-[var(--cg-text)]">
            Explore Career
          </h1>
          <p className="font-body text-xs text-[var(--cg-text-muted)]">
            {domains.length} Domains · {pagination.total} Engineering Roles
          </p>
        </div>
      </div>

      {/* Featured Career / Target Role Hero Card */}
      {featuredRole && (
        <article className="flex flex-col gap-3 rounded-[24px] bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-label text-[11px] font-semibold uppercase tracking-wider text-[var(--cg-hero-accent)]">
                {isShowingActiveTrack ? "Active Career Track" : "Featured Role"}
              </span>
              <h2 className="mt-0.5 font-headline text-xl font-bold">
                {featuredRole.title}
              </h2>
              <p className="font-body text-xs capitalize text-[var(--cg-hero-accent)]">
                {featuredRole.difficulty} · ~{featuredRole.estimatedWeeks} weeks
              </p>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-white/15 bg-white/10 px-3 py-1.5">
              <Sparkles className="h-4 w-4 text-[var(--cg-hero-accent)]" aria-hidden="true" />
              <span className="font-label mt-0.5 text-[10px] text-white/80">
                Roadmap
              </span>
            </div>
          </div>

          <p className="font-body line-clamp-2 text-xs text-[var(--cg-hero-muted)]">
            {featuredRole.summary}
          </p>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              href={`/careers/${featuredRole.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cg-mint-glow)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-mint)]"
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              View Profile & Roadmap
            </Link>
            <Link
              href="/curriculum"
              className="font-label text-xs font-semibold text-[var(--cg-hero-accent)] hover:underline"
            >
              Learning Hub →
            </Link>
          </div>
        </article>
      )}

      {/* Skill Readiness Breakdown */}
      {topSkills.length > 0 && (
        <section aria-label="Skill Readiness Breakdown" className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-[var(--cg-text)]">
              Skill Readiness Breakdown
            </h2>
            <span className="font-label text-xs font-semibold text-[var(--cg-primary)]">
              {topSkills.length} Core Areas
            </span>
          </div>
          <div className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 p-4 shadow-xs">
            {topSkills.map((sk) => (
              <div key={sk.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-title font-semibold text-[var(--cg-text)]">
                    {sk.name}
                  </span>
                  <span className="font-label tabular-nums text-[var(--cg-primary)]">
                    {sk.evidenceScore}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cg-progress-track)]">
                  <div
                    style={{ width: `${Math.max(4, sk.evidenceScore)}%` }}
                    className="h-full rounded-full bg-[var(--cg-emerald-accent)]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Domain Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-[var(--cg-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search roles, skills, or technologies"
            placeholder="Search role, Python, React..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] py-2.5 pl-10 pr-4 text-sm"
          />
        </div>

        <select
          aria-label="Filter by career domain"
          value={selectedDomain}
          onChange={(e) => {
            setSelectedDomain(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-xs font-medium"
        >
          <option value="all">All {domains.length} Domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <StatusBanner variant="error" title="Career Explorer notice" description={error} />
      )}

      {compareSlugs.length > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5">
          <span className="truncate text-xs font-medium">
            Compare ({compareSlugs.length}/3): {compareSlugs.join(", ")}
          </span>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              disabled={compareSlugs.length < 2}
              onClick={runCompare}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-primary)] px-3 py-1 text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-50"
            >
              <GitCompare className="h-3 w-3" aria-hidden="true" />
              Compare
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareSlugs([]);
                setComparisons([]);
              }}
              className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-1 text-xs"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {comparisons.length >= 2 && (
        <section className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm">
          <h2 className="font-headline text-base font-bold">Role Comparison</h2>
          {comparisons.map((c) => (
            <div
              key={c.role.slug}
              className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3 text-xs"
            >
              <p className="font-semibold text-[var(--cg-text)]">{c.role.title}</p>
              <p className="mt-0.5 capitalize text-[var(--cg-text-muted)]">
                {c.role.difficulty} · ~{c.role.estimatedWeeks} wks
              </p>
              <p className="mt-1.5 text-[var(--cg-text-muted)]">
                Skills: {c.role.skills.map((s) => s.name).join(", ") || "—"}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Career Catalog Cards */}
      {roles.length === 0 ? (
        <StatusBanner
          variant="empty"
          title="No matching career roles"
          description="Try clearing your search or switching domains."
        />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {roles.map((role) => {
              const isSelectedForCompare = compareSlugs.includes(role.slug);
              return (
                <article
                  key={role.id}
                  className="flex flex-col gap-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 truncate font-semibold text-[var(--cg-primary)]">
                      <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {role.domain?.name ?? role.family}
                    </span>
                    <span className="shrink-0 capitalize text-[var(--cg-text-muted)]">
                      {role.difficulty}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-title text-base font-semibold">{role.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--cg-text-muted)]">
                      {role.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleCompare(role.slug)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                        isSelectedForCompare
                          ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                          : "border border-[var(--cg-border)] text-[var(--cg-text-muted)]"
                      }`}
                    >
                      {isSelectedForCompare ? "Selected" : "+ Compare"}
                    </button>
                    <Link
                      href={`/careers/${role.slug}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cg-on-primary)]"
                    >
                      View Profile
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-1.5 font-medium disabled:opacity-50"
              >
                ← Prev
              </button>
              <span className="text-[var(--cg-text-muted)]">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-1.5 font-medium disabled:opacity-50"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

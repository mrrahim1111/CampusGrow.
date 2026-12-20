"use client";

import { CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";

interface ContentDraftRow {
  id: string;
  stage: string;
  targetSlug: string;
  title: string;
  status: string;
  modelId: string;
  versionNumber: number;
  validationReportJson?: {
    valid: boolean;
    warnings: string[];
    errors: string[];
  };
}

export function AdminGeminiContentCard() {
  const [stage, setStage] = useState("lesson");
  const [topic, setTopic] = useState("");
  const [targetSlug, setTargetSlug] = useState("");
  const [technology, setTechnology] = useState("python");
  const [difficulty, setDifficulty] = useState("beginner");
  const [drafts, setDrafts] = useState<ContentDraftRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function loadDrafts() {
    const res = await apiFetch<{ drafts: ContentDraftRow[] }>(
      "/api/admin/content",
    ).catch(() => ({ drafts: [] }));
    setDrafts(res.drafts);
  }

  useEffect(() => {
    let active = true;
    apiFetch<{ drafts: ContentDraftRow[] }>("/api/admin/content")
      .then((res) => {
        if (active) setDrafts(res.drafts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await apiFetch<{ draft: ContentDraftRow }>(
        "/api/admin/content",
        {
          method: "POST",
          body: JSON.stringify({
            stage,
            topic,
            targetSlug,
            technology,
            difficulty,
          }),
        },
      );
      setMsg(
        `Gemini generated ${res.draft.stage} draft v${res.draft.versionNumber} (${res.draft.status}).`,
      );
      setTopic("");
      setTargetSlug("");
      await loadDrafts();
    } catch (error) {
      setErr(
        error instanceof Error ? error.message : "Gemini generation failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish(draftId: string) {
    setMsg(null);
    setErr(null);
    try {
      await apiFetch("/api/admin/content", {
        method: "PATCH",
        body: JSON.stringify({ draftId }),
      });
      setMsg("Draft validated, approved, and published to Learning Hub.");
      await loadDrafts();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Publish failed.");
    }
  }

  return (
    <section className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--cg-primary)]" />
        <h2 className="text-base font-semibold">
          Gemini Learning Content Studio (Staged &amp; Validated)
        </h2>
      </div>
      <p className="text-xs text-[var(--cg-text-muted)]">
        Generate original Lessons, Courses, References, Coding Challenges (with test cases), or Interview Q&amp;As via Gemini API. Outputs save as drafts until validated &amp; published.
      </p>

      {msg && (
        <div className="rounded-xl bg-[var(--cg-mint-glow)] px-3 py-2 text-xs font-semibold text-[var(--cg-on-mint)]">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {err}
        </div>
      )}

      <form onSubmit={handleGenerate} className="grid gap-3 md:grid-cols-2">
        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
        >
          <option value="lesson">Lesson (10-Part + 5-Quiz)</option>
          <option value="course">Course + Sub-Course + Module</option>
          <option value="reference">Programming Reference Entry</option>
          <option value="challenge">Coding Challenge + Test Cases</option>
          <option value="interview">Interview Prep Q&amp;A</option>
          <option value="tutorial">Technology Tutorial Track</option>
        </select>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
        >
          <option value="beginner">Beginner / Easy</option>
          <option value="medium">Intermediate / Medium</option>
          <option value="hard">Advanced / Hard</option>
        </select>

        <input
          required
          placeholder="Topic (e.g. Python Asyncio & Tasks)"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (!targetSlug) {
              setTargetSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, ""),
              );
            }
          }}
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
        />

        <input
          required
          placeholder="Slug (e.g. python-asyncio-tasks)"
          value={targetSlug}
          onChange={(e) => setTargetSlug(e.target.value)}
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
        />

        <input
          placeholder="Technology / DSA Topic (e.g. python, arrays, system-design)"
          value={technology}
          onChange={(e) => setTechnology(e.target.value)}
          className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)] disabled:opacity-60"
        >
          {busy ? "Generating via Gemini..." : "Generate Validated Draft"}
        </button>
      </form>

      {drafts.length > 0 && (
        <div className="space-y-2 border-t border-[var(--cg-border)] pt-3">
          <p className="text-xs font-semibold uppercase text-[var(--cg-text-muted)]">
            Recent Gemini Drafts ({drafts.length})
          </p>
          {drafts.slice(0, 8).map((d) => (
            <div
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-xs"
            >
              <div>
                <span className="font-semibold">{d.title}</span>
                <span className="ml-2 text-[var(--cg-text-muted)]">
                  {d.stage} · v{d.versionNumber} · {d.modelId} ·{" "}
                  {d.validationReportJson?.valid ? "Valid" : "Needs fixes"}
                </span>
              </div>
              {d.status !== "published" ? (
                <button
                  type="button"
                  onClick={() => void handlePublish(d.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--cg-primary)] px-3 py-1 font-medium text-[var(--cg-on-primary)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve &amp; Publish
                </button>
              ) : (
                <span className="font-semibold text-[var(--cg-success)]">
                  Published
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

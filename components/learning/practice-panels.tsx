"use client";

import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  HelpCircle,
  Play,
  Terminal,
} from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { LearningCodePlayground } from "./code-playground";

export interface TutorialRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  prerequisitesJson: string[];
  runnableRuntime: string;
  tocJson: Array<{ slug: string; title: string; summary: string }>;
}

export interface ReferenceRow {
  id: string;
  technologySlug: string;
  technologyName: string;
  category: string;
  slug: string;
  title: string;
  syntaxSignature: string;
  description: string;
  exampleCode: string;
  runnableRuntime: string;
  notes: string;
}

export interface DsaTopicRow {
  slug: string;
  title: string;
  level: string;
  summary: string;
  complexityNote: string;
  visualDiagram: string;
  keyPatterns: string[];
  pythonSnippet: string;
}

export interface ChallengeRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  dsaTopicSlug: string;
  difficulty: string;
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraintsText: string;
  examplesJson: Array<{ input: string; output: string; explanation?: string }>;
  starterCodeJson: { python312?: string; node22?: string };
  complexityAnalysis: string;
  hintsJson: string[];
  tagsJson: string[];
  solved?: boolean;
}

export interface ExerciseRow {
  id: string;
  tutorialSlug: string;
  exerciseType: string;
  difficulty: string;
  prompt: string;
  codeSnippet: string;
  optionsJson: string[];
  solved?: boolean;
}

export interface InterviewRow {
  id: string;
  domainSlug: string;
  domainName: string;
  difficulty: string;
  question: string;
  answerSummary: string;
  keyPointsJson: string[];
  codeExample: string | null;
  followUpsJson: string[];
}

export function TutorialsPanel({
  tutorials,
  onSelectTechReference,
}: {
  tutorials: TutorialRow[];
  onSelectTechReference: (techSlug: string) => void;
}) {
  const [cat, setCat] = useState("all");
  const [openSlug, setOpenSlug] = useState<string | null>(
    tutorials[0]?.slug ?? null,
  );

  const categories = ["all", "web", "language", "data", "mobile", "cloud", "cs"];
  const visible =
    cat === "all" ? tutorials : tutorials.filter((t) => t.category === cat);

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold capitalize ${
              cat === c
                ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
            }`}
          >
            {c === "cs" ? "CS & Linux" : c}
          </button>
        ))}
      </div>

      {visible.map((tut) => {
        const isOpen = openSlug === tut.slug;
        return (
          <article
            key={tut.id}
            className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-xs"
          >
            <button
              type="button"
              onClick={() => setOpenSlug(isOpen ? null : tut.slug)}
              className="flex w-full items-center justify-between gap-2 p-4 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--cg-surface-muted)] px-2 py-0.5 font-label text-[10px] font-semibold uppercase text-[var(--cg-primary)]">
                    {tut.category}
                  </span>
                  {tut.runnableRuntime !== "reference_only" && (
                    <span className="rounded-full bg-[var(--cg-mint-glow)] px-2 py-0.5 font-label text-[10px] font-semibold text-[var(--cg-on-mint)]">
                      Tryit Live
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-title text-sm font-bold text-[var(--cg-text)]">
                  {tut.title}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-[var(--cg-text-muted)]">
                  {tut.summary}
                </p>
              </div>
              {isOpen ? (
                <ChevronDown className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0" />
              )}
            </button>

            {isOpen && (
              <div className="space-y-3 border-t border-[var(--cg-border)] p-4">
                <div className="text-xs text-[var(--cg-text-muted)]">
                  <strong className="text-[var(--cg-text)]">Prerequisites:</strong>{" "}
                  {(tut.prerequisitesJson ?? []).join(", ") || "None"}
                </div>
                <div className="space-y-1.5">
                  <p className="font-label text-[11px] font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
                    Table of Contents
                  </p>
                  {(tut.tocJson ?? []).map((ch, idx) => (
                    <div
                      key={ch.slug}
                      className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2.5 text-xs"
                    >
                      <p className="font-semibold text-[var(--cg-text)]">
                        {idx + 1}. {ch.title}
                      </p>
                      <p className="mt-0.5 text-[var(--cg-text-muted)]">
                        {ch.summary}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTechReference(tut.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cg-cta-dark-bg)] px-3.5 py-1.5 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Syntax Reference &amp; Tryit Examples
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function ReferencesPanel({
  references,
  selectedTech,
  onSelectTech,
}: {
  references: ReferenceRow[];
  selectedTech: string;
  onSelectTech: (slug: string) => void;
}) {
  const techs = Array.from(
    new Map(
      references.map((r) => [r.technologySlug, r.technologyName]),
    ).entries(),
  );

  const visible =
    selectedTech === "all"
      ? references
      : references.filter((r) => r.technologySlug === selectedTech);

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectTech("all")}
          className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold ${
            selectedTech === "all"
              ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
              : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
          }`}
        >
          All Tech
        </button>
        {techs.map(([slug, name]) => (
          <button
            key={slug}
            type="button"
            onClick={() => onSelectTech(slug)}
            className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold ${
              selectedTech === slug
                ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {visible.map((ref) => (
        <div
          key={ref.id}
          className="space-y-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[var(--cg-surface-muted)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-primary)]">
              {ref.technologyName} · {ref.category}
            </span>
          </div>
          <h3 className="font-title text-sm font-bold text-[var(--cg-text)]">
            {ref.title}
          </h3>
          <code className="block overflow-x-auto rounded-xl bg-[var(--cg-background)] px-3 py-2 font-code text-xs text-[var(--cg-primary)]">
            {ref.syntaxSignature}
          </code>
          <p className="text-xs leading-relaxed text-[var(--cg-text-muted)]">
            {ref.description}
          </p>
          <LearningCodePlayground
            title={`${ref.title} — Tryit`}
            language={ref.technologySlug}
            initialCode={ref.exampleCode}
            explicitRuntime={ref.runnableRuntime}
          />
          {ref.notes && (
            <p className="text-[11px] text-[var(--cg-text-muted)]">
              Note: {ref.notes}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function DsaAndPrepPanel({
  dsaTopics,
  challenges,
  exercises,
  interviews,
}: {
  dsaTopics: DsaTopicRow[];
  challenges: ChallengeRow[];
  exercises: ExerciseRow[];
  interviews: InterviewRow[];
}) {
  const [subTab, setSubTab] = useState<
    "topics" | "challenges" | "exercises" | "interview"
  >("challenges");
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(
    challenges[0]?.id ?? null,
  );
  const [runtime, setRuntime] = useState<"python312" | "node22">("python312");
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [evalByChallenge, setEvalByChallenge] = useState<
    Record<
      string,
      {
        status: string;
        passedCases: number;
        totalCases: number;
        results: Array<{
          caseId: string;
          description: string;
          isHidden: boolean;
          passed: boolean;
          actualStdout?: string;
          expectedStdout?: string;
          stderr?: string;
        }>;
      }
    >
  >({});
  const [showHint, setShowHint] = useState(false);

  // Interactive Exercise local answers
  const [exFeedback, setExFeedback] = useState<
    Record<string, { isCorrect: boolean; hint?: string | null; explanation?: string | null }>
  >({});

  // Interview domain filter
  const [intDomain, setIntDomain] = useState("all");

  const activeChallenge =
    challenges.find((c) => c.id === activeChallengeId) ?? challenges[0] ?? null;

  const evalOutput = activeChallenge ? (evalByChallenge[activeChallenge.id] ?? null) : null;

  const activeKey = activeChallenge ? `${activeChallenge.id}:${runtime}` : "";
  const activeCode = activeChallenge
    ? codeDrafts[activeKey] ??
      (runtime === "python312"
        ? activeChallenge.starterCodeJson.python312 ?? ""
        : activeChallenge.starterCodeJson.node22 ?? "")
    : "";

  async function handleSubmitChallenge() {
    if (!activeChallenge) return;
    const cid = activeChallenge.id;
    setSubmitting(true);
    try {
      const res = await apiFetch<NonNullable<typeof evalOutput>>(
        "/api/learning/challenges/submit",
        {
          method: "POST",
          body: JSON.stringify({
            challengeId: cid,
            runtime,
            code: activeCode,
          }),
        },
      );
      setEvalByChallenge((prev) => ({ ...prev, [cid]: res }));
    } catch (err) {
      setEvalByChallenge((prev) => ({
        ...prev,
        [cid]: {
          status: "error",
          passedCases: 0,
          totalCases: 0,
          results: [
            {
              caseId: "err",
              description: "Execution failed",
              isHidden: false,
              passed: false,
              stderr:
                err instanceof Error ? err.message : "Could not run challenge.",
            },
          ],
        },
      }));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitExercise(exId: string, ans: string) {
    const res = await apiFetch<{
      isCorrect: boolean;
      hint: string | null;
      explanation: string | null;
    }>("/api/learning/exercises/submit", {
      method: "POST",
      body: JSON.stringify({ exerciseId: exId, answer: ans }),
    });
    setExFeedback((prev) => ({ ...prev, [exId]: res }));
  }

  const interviewDomains = Array.from(
    new Map(interviews.map((i) => [i.domainSlug, i.domainName])).entries(),
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: "challenges", label: `Coding (${challenges.length})` },
            { id: "topics", label: `DSA Topics (${dsaTopics.length})` },
            { id: "exercises", label: `Exercises (${exercises.length})` },
            { id: "interview", label: `Interview (${interviews.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 font-label text-xs font-semibold ${
              subTab === t.id
                ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Coding Challenges Runner */}
      {subTab === "challenges" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {challenges.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setActiveChallengeId(ch.id);
                  setShowHint(false);
                }}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs ${
                  activeChallenge?.id === ch.id
                    ? "border-[var(--cg-emerald-accent)] bg-[var(--cg-surface)] font-semibold ring-1 ring-[var(--cg-emerald-accent)]"
                    : "border-[var(--cg-border)] bg-[var(--cg-surface)]/70 text-[var(--cg-text-muted)]"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {ch.solved && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cg-success)]" />
                  )}
                  <span>{ch.title}</span>
                </div>
                <span className="text-[10px] capitalize text-[var(--cg-primary)]">
                  {ch.difficulty} · {ch.dsaTopicSlug}
                </span>
              </button>
            ))}
          </div>

          {activeChallenge && (
            <div className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-headline text-base font-bold text-[var(--cg-text)]">
                    {activeChallenge.title}
                  </h3>
                  <p className="text-[11px] capitalize text-[var(--cg-primary)]">
                    {activeChallenge.difficulty} · {activeChallenge.dsaTopicSlug} ·{" "}
                    {activeChallenge.complexityAnalysis}
                  </p>
                </div>
                <select
                  aria-label="Runtime"
                  value={runtime}
                  onChange={(e) =>
                    setRuntime(e.target.value as "python312" | "node22")
                  }
                  className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="python312">Python 3.12</option>
                  <option value="node22">Node.js 22</option>
                </select>
              </div>

              <p className="text-xs leading-relaxed text-[var(--cg-text-muted)]">
                {activeChallenge.problemStatement}
              </p>

              {(activeChallenge.examplesJson ?? []).map((ex, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-2.5 text-xs"
                >
                  <p className="font-semibold text-[var(--cg-text)]">
                    Example {i + 1}
                  </p>
                  <pre className="mt-1 font-code text-[var(--cg-text-muted)]">
                    Input: {ex.input} | Output: {ex.output}
                  </pre>
                </div>
              ))}

              <textarea
                value={activeCode}
                onChange={(e) =>
                  setCodeDrafts((prev) => ({
                    ...prev,
                    [activeKey]: e.target.value,
                  }))
                }
                rows={10}
                spellCheck={false}
                className="w-full rounded-2xl bg-[var(--cg-code-background)] p-3.5 font-code text-xs leading-relaxed text-[var(--cg-code-text)]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-3 py-1.5 text-xs font-medium"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[var(--cg-primary)]" />
                  {showHint ? "Hide Hint" : "Show Hint"}
                </button>
                <button
                  type="button"
                  onClick={handleSubmitChallenge}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cg-cta-dark-bg)] px-4 py-1.5 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)] disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {submitting ? "Evaluating Cases..." : "Run & Submit Tests"}
                </button>
              </div>

              {showHint && activeChallenge.hintsJson[0] && (
                <div className="rounded-xl bg-[var(--cg-surface-muted)] p-3 text-xs text-[var(--cg-text)]">
                  Hint: {activeChallenge.hintsJson[0]}
                </div>
              )}

              {evalOutput && (
                <div className="space-y-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span
                      className={
                        evalOutput.status === "passed"
                          ? "text-[var(--cg-success)]"
                          : "text-red-600"
                      }
                    >
                      {evalOutput.status === "passed"
                        ? "All Test Cases Passed!"
                        : `Verdict: ${evalOutput.status.toUpperCase()}`}
                    </span>
                    <span>
                      {evalOutput.passedCases}/{evalOutput.totalCases} Passed
                    </span>
                  </div>
                  {evalOutput.results.map((r) => (
                    <div
                      key={r.caseId}
                      className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{r.description}</span>
                        <span
                          className={
                            r.passed
                              ? "font-semibold text-[var(--cg-success)]"
                              : "font-semibold text-red-600"
                          }
                        >
                          {r.passed ? "PASS" : "FAIL"}
                        </span>
                      </div>
                      {!r.isHidden && !r.passed && r.expectedStdout !== undefined && (
                        <p className="mt-1 font-code text-[11px] text-[var(--cg-text-muted)]">
                          Expected: {r.expectedStdout} | Got: {r.actualStdout}
                        </p>
                      )}
                      {r.stderr && (
                        <p className="mt-1 font-code text-[11px] text-red-600">
                          {r.stderr}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 18 DSA Topic Guides */}
      {subTab === "topics" && (
        <div className="space-y-3">
          {dsaTopics.map((topic) => (
            <article
              key={topic.slug}
              className="space-y-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-title text-sm font-bold text-[var(--cg-text)]">
                  {topic.title}
                </h3>
                <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[10px] font-semibold text-[var(--cg-on-mint)]">
                  {topic.level}
                </span>
              </div>
              <p className="text-xs text-[var(--cg-text-muted)]">
                {topic.summary}
              </p>
              <p className="font-code text-[11px] text-[var(--cg-primary)]">
                {topic.complexityNote}
              </p>
              <pre className="overflow-x-auto rounded-xl bg-[var(--cg-background)] p-2.5 font-code text-[11px] text-[var(--cg-text)]">
                {topic.visualDiagram}
              </pre>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-[var(--cg-text-muted)]">
                {topic.keyPatterns.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
              <LearningCodePlayground
                title={`${topic.title} Example`}
                language="python"
                initialCode={topic.pythonSnippet}
                explicitRuntime="python312"
              />
            </article>
          ))}
        </div>
      )}

      {/* Interactive Exercises */}
      {subTab === "exercises" && (
        <div className="space-y-3">
          {exercises.map((ex) => {
            const fb = exFeedback[ex.id];
            return (
              <div
                key={ex.id}
                className="space-y-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold uppercase text-[var(--cg-primary)]">
                    {ex.tutorialSlug} · {ex.exerciseType.replace("_", " ")}
                  </span>
                  {ex.solved && (
                    <span className="font-semibold text-[var(--cg-success)]">
                      Solved
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[var(--cg-text)]">
                  {ex.prompt}
                </p>
                {ex.codeSnippet && (
                  <pre className="overflow-x-auto rounded-xl bg-[var(--cg-code-background)] p-3 font-code text-xs text-[var(--cg-code-text)]">
                    <code>{ex.codeSnippet}</code>
                  </pre>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {(ex.optionsJson ?? []).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => void handleSubmitExercise(ex.id, opt)}
                      className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3 py-2 text-left font-code text-xs hover:border-[var(--cg-emerald-accent)]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {fb && (
                  <div
                    className={`rounded-xl p-2.5 text-xs ${
                      fb.isCorrect
                        ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                        : "bg-amber-50 text-amber-900"
                    }`}
                  >
                    {fb.isCorrect
                      ? `Correct! ${fb.explanation ?? ""}`
                      : `Try again — Hint: ${fb.hint ?? "Review the snippet flow."}`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Interview Prep (11 CS Domains) */}
      {subTab === "interview" && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setIntDomain("all")}
              className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold ${
                intDomain === "all"
                  ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                  : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
              }`}
            >
              All 11 Topics
            </button>
            {interviewDomains.map(([slug, name]) => (
              <button
                key={slug}
                type="button"
                onClick={() => setIntDomain(slug)}
                className={`shrink-0 rounded-full px-3 py-1 font-label text-xs font-semibold ${
                  intDomain === slug
                    ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                    : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          {interviews
            .filter((i) => intDomain === "all" || i.domainSlug === intDomain)
            .map((iq) => (
              <details
                key={iq.id}
                className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
              >
                <summary className="cursor-pointer list-none space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase text-[var(--cg-primary)]">
                      {iq.domainName}
                    </span>
                    <span className="capitalize text-[var(--cg-text-muted)]">
                      {iq.difficulty}
                    </span>
                  </div>
                  <p className="font-title text-sm font-bold text-[var(--cg-text)]">
                    {iq.question}
                  </p>
                </summary>
                <div className="mt-3 space-y-2 border-t border-[var(--cg-border)] pt-3 text-xs">
                  <p className="leading-relaxed text-[var(--cg-text)]">
                    {iq.answerSummary}
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-[var(--cg-text-muted)]">
                    {(iq.keyPointsJson ?? []).map((kp, idx) => (
                      <li key={idx}>{kp}</li>
                    ))}
                  </ul>
                  {(iq.followUpsJson ?? []).length > 0 && (
                    <p className="text-[11px] font-medium text-[var(--cg-primary)]">
                      Follow-up: {iq.followUpsJson[0]}
                    </p>
                  )}
                </div>
              </details>
            ))}
        </div>
      )}
    </div>
  );
}

export { Code2, Terminal };

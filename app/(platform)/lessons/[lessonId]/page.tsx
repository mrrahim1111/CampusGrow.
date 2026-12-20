"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Bookmark, Check, ExternalLink, Sparkles } from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { LearningCodePlayground } from "@/components/learning/code-playground";
import { MentorMarkdownRenderer } from "@/components/mentor/markdown-renderer";
import { apiFetch } from "@/lib/api-client";

interface LessonResourceItem {
  id: string;
  kind: string;
  title: string;
  url: string | null;
  notes: string | null;
}

interface LessonData {
  id: string;
  moduleTitle?: string;
  title: string;
  versionNumber: number;
  completed?: boolean;
  resources?: LessonResourceItem[];
  siblingLessons?: Array<{ id: string; title: string; slug: string }>;
  content: {
    whatItIs: string;
    whyItExists: string;
    howItIsUsed: string;
    conceptExplanation: string;
    analogy: string;
    internalMechanics: string;
    productionContext: string;
    learningObjectives?: string[];
    commonMistakes?: string[];
    bestPractices?: string[];
    keyTakeaways?: string[];
    practiceExercises?: string[];
    relatedTopics?: string[];
    estimatedMinutes?: number;
    codeExamples: Array<{ language: string; title: string; code: string }>;
    knowledgeCheck: Array<{
      id: string;
      prompt: string;
      options: Array<{ key: string; label: string }>;
    }>;
  };
}

interface QuizFeedback {
  score: number;
  totalQuestions: number;
  passed: boolean;
  feedback: Array<{
    questionId: string;
    correctOptionKey: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export default function LessonReaderPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = params.lessonId;

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<QuizFeedback | null>(null);
  const [progressSaved, setProgressSaved] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState<string | null>(null);
  const [assistantBusy, setAssistantBusy] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ lesson: LessonData }>(`/api/lessons/${lessonId}`)
      .then((res) => {
        if (!active) return;
        setLesson(res.lesson);
        if (res.lesson.completed) {
          setProgressSaved(true);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load lesson.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lessonId]);

  async function markCompleted() {
    await apiFetch("/api/progress", {
      method: "POST",
      body: JSON.stringify({
        lessonId,
        status: "completed",
        lastSectionIndex: 5,
      }),
    });
    setProgressSaved(true);
  }

  async function submitQuiz(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<QuizFeedback>(`/api/lessons/${lessonId}/quiz`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
    setQuizResult(res);
    if (res.passed) {
      await markCompleted();
    }
  }

  async function askLessonAssistant(promptOverride?: string) {
    const qText = (promptOverride ?? assistantPrompt).trim();
    if (!qText || assistantBusy) return;
    setAssistantBusy(true);
    try {
      const res = await apiFetch<{ reply: string }>("/api/learning/assistant", {
        method: "POST",
        body: JSON.stringify({ lessonId, question: qText }),
      });
      setAssistantAnswer(res.reply);
      if (!promptOverride) setAssistantPrompt("");
    } catch (err) {
      setAssistantAnswer(
        err instanceof Error ? err.message : "Could not reach AI Assistant.",
      );
    } finally {
      setAssistantBusy(false);
    }
  }

  async function handleBookmark() {
    if (!lesson) return;
    await apiFetch("/api/bookmarks", {
      method: "POST",
      body: JSON.stringify({
        targetType: "lesson",
        targetId: lesson.id,
        title: lesson.title,
        href: `/lessons/${lesson.id}`,
      }),
    });
    setBookmarked(true);
  }

  if (loading) {
    return <StatusBanner variant="loading" title="Loading lesson..." />;
  }

  if (error || !lesson) {
    return (
      <StatusBanner
        variant="error"
        title="Lesson unavailable"
        description={error ?? "Lesson not found."}
      />
    );
  }

  const siblings = lesson.siblingLessons ?? [];
  const resources = lesson.resources ?? [];

  return (
    <div className="space-y-6">
      <Link
        href="/curriculum"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--cg-primary)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Learning Hub
      </Link>

      <div className="flex flex-col gap-5">
        {siblings.length > 1 && (
          <aside className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
              {lesson.moduleTitle ?? "Module"}
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
              {siblings.map((sib) => (
                <li key={sib.id}>
                  <Link
                    href={`/lessons/${sib.id}`}
                    className={`block rounded-full px-3 py-1.5 transition-colors ${
                      sib.id === lesson.id
                        ? "bg-[var(--cg-mint-glow)] font-semibold text-[var(--cg-on-mint)]"
                        : "border border-[var(--cg-border)] text-[var(--cg-text-muted)] hover:text-[var(--cg-text)]"
                    }`}
                  >
                    {sib.title}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <div className="space-y-6">
          <article className="space-y-6 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
                  Lesson · v{lesson.versionNumber} · ~
                  {lesson.content.estimatedMinutes ?? 20} min
                </span>
                <h1 className="mt-1 text-2xl font-semibold md:text-3xl">
                  {lesson.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={handleBookmark}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cg-border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--cg-surface-muted)]"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                {bookmarked ? "Bookmarked" : "Bookmark"}
              </button>
            </header>

            {(lesson.content.learningObjectives?.length ?? 0) > 0 && (
              <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4">
                <h2 className="text-sm font-semibold">Learning Objectives</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--cg-text-muted)]">
                  {lesson.content.learningObjectives!.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h2 className="text-base font-semibold">1. What It Is</h2>
              <p className="mt-2 leading-relaxed text-[var(--cg-text-muted)]">
                {lesson.content.whatItIs}
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold">2. Why It Exists</h2>
              <p className="mt-2 leading-relaxed text-[var(--cg-text-muted)]">
                {lesson.content.whyItExists}
              </p>
            </section>

            <section className="rounded-2xl bg-[var(--cg-surface-muted)] p-5">
              <h2 className="text-base font-semibold">
                3. Mental Model & Analogy
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--cg-text)]">
                {lesson.content.analogy}
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold">
                4. How It Is Used & Internal Mechanics
              </h2>
              <p className="mt-2 leading-relaxed text-[var(--cg-text-muted)]">
                {lesson.content.howItIsUsed}
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold">
                5. Production Context & Edge Cases
              </h2>
              <p className="mt-2 leading-relaxed text-[var(--cg-text-muted)]">
                {lesson.content.productionContext}
              </p>
            </section>

            {((lesson.content.commonMistakes?.length ?? 0) > 0 ||
              (lesson.content.bestPractices?.length ?? 0) > 0) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {(lesson.content.commonMistakes?.length ?? 0) > 0 && (
                  <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4">
                    <h2 className="text-sm font-semibold">Common Mistakes</h2>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--cg-text-muted)]">
                      {lesson.content.commonMistakes!.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {(lesson.content.bestPractices?.length ?? 0) > 0 && (
                  <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4">
                    <h2 className="text-sm font-semibold">Best Practices</h2>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--cg-text-muted)]">
                      {lesson.content.bestPractices!.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {(lesson.content.keyTakeaways?.length ?? 0) > 0 && (
              <section className="rounded-2xl bg-[var(--cg-surface-muted)] p-4">
                <h2 className="text-sm font-semibold">Key Takeaways</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--cg-text)]">
                  {lesson.content.keyTakeaways!.map((t, idx) => (
                    <li key={idx}>{t}</li>
                  ))}
                </ul>
              </section>
            )}

            {(lesson.content.practiceExercises?.length ?? 0) > 0 && (
              <section className="rounded-2xl border border-[var(--cg-border)] p-4">
                <h2 className="text-sm font-semibold">Practice Exercises</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--cg-text-muted)]">
                  {lesson.content.practiceExercises!.map((ex, idx) => (
                    <li key={idx}>{ex}</li>
                  ))}
                </ul>
              </section>
            )}

            {lesson.content.codeExamples.map((ex, idx) => (
              <LearningCodePlayground
                key={idx}
                title={ex.title}
                language={ex.language}
                initialCode={ex.code}
              />
            ))}

            {/* Contextual Lesson AI Learning Assistant */}
            <section className="rounded-2xl border border-[var(--cg-emerald-accent)]/30 bg-[var(--cg-surface-muted)]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[var(--cg-text)]">
                    Lesson AI Learning Assistant
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAssistantOpen((v) => !v)}
                  className="rounded-full bg-[var(--cg-cta-dark-bg)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)]"
                >
                  {assistantOpen ? "Hide Assistant" : "Ask About This Lesson"}
                </button>
              </div>

              {assistantOpen && (
                <div className="mt-3 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Explain this concept simpler",
                      "Give me another practical example",
                      "What mistakes should I avoid?",
                      "Give me a hint for the quiz",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => void askLessonAssistant(preset)}
                        className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--cg-emerald-accent)]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={assistantPrompt}
                      onChange={(e) => setAssistantPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void askLessonAssistant();
                        }
                      }}
                      placeholder="Ask for clarification, hints, or debugging help..."
                      className="flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2 text-xs text-[var(--cg-text)]"
                    />
                    <button
                      type="button"
                      disabled={assistantBusy || !assistantPrompt.trim()}
                      onClick={() => void askLessonAssistant()}
                      className="rounded-xl bg-[var(--cg-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--cg-on-primary)] disabled:opacity-60"
                    >
                      {assistantBusy ? "..." : "Ask"}
                    </button>
                  </div>
                  {assistantAnswer && (
                    <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 text-xs">
                      <MentorMarkdownRenderer content={assistantAnswer} />
                    </div>
                  )}
                </div>
              )}
            </section>

            <div className="flex items-center justify-between border-t border-[var(--cg-border)] pt-5">
              <span className="text-xs text-[var(--cg-text-muted)]">
                {progressSaved
                  ? "Progress saved as completed."
                  : "Mark when finished reading."}
              </span>
              <button
                type="button"
                onClick={markCompleted}
                disabled={progressSaved}
                className={
                  progressSaved
                    ? "inline-flex items-center gap-1.5 rounded-xl bg-[var(--cg-mint-glow)] px-4 py-2 text-sm font-semibold text-[var(--cg-on-mint)]"
                    : "rounded-xl border border-[var(--cg-border)] px-4 py-2 text-sm font-medium hover:bg-[var(--cg-surface-muted)]"
                }
              >
                {progressSaved ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Completed
                  </>
                ) : (
                  "Mark Lesson Completed"
                )}
              </button>
            </div>
          </article>

          <form
            onSubmit={submitQuiz}
            className="space-y-5 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm md:p-8"
          >
            <h2 className="text-lg font-semibold">5-Question Knowledge Check</h2>
            {lesson.content.knowledgeCheck.map((q, idx) => {
              const itemFeedback = quizResult?.feedback.find(
                (f) => f.questionId === q.id,
              );
              return (
                <fieldset
                  key={q.id}
                  className="space-y-2 rounded-2xl border border-[var(--cg-border)] p-4"
                >
                  <legend className="px-1 text-sm font-medium">
                    {idx + 1}. {q.prompt}
                  </legend>
                  <div className="space-y-2">
                    {q.options.map((opt) => (
                      <label
                        key={opt.key}
                        className="flex cursor-pointer items-center gap-2 text-sm"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt.key}
                          checked={answers[q.id] === opt.key}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                          }
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                  {itemFeedback && (
                    <p
                      className={`mt-2 text-xs font-medium ${
                        itemFeedback.isCorrect
                          ? "text-[var(--cg-success)]"
                          : "text-[var(--cg-danger)]"
                      }`}
                    >
                      {itemFeedback.isCorrect ? "Correct — " : "Incorrect — "}
                      {itemFeedback.explanation}
                    </p>
                  )}
                </fieldset>
              );
            })}

            <button
              type="submit"
              className="rounded-xl bg-[var(--cg-primary)] px-5 py-2.5 text-sm font-medium text-[var(--cg-on-primary)] hover:bg-[var(--cg-primary-hover)]"
            >
              Submit Knowledge Check
            </button>

            {quizResult && (
              <StatusBanner
                variant={quizResult.passed ? "success" : "info"}
                title={`Score: ${quizResult.score} / ${quizResult.totalQuestions}`}
                description={
                  quizResult.passed
                    ? "Great work! This lesson has been marked completed."
                    : "Review the explanations above and try again."
                }
              />
            )}
          </form>
        </div>

        <aside className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
              Learning Resources
            </p>
            {resources.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--cg-text-muted)]">
                No external PDFs or videos attached to this lesson yet; all core material is included in the lesson above.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-xs">
                {resources.map((res) => (
                  <li
                    key={res.id}
                    className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3"
                  >
                    <span className="font-semibold uppercase text-[var(--cg-primary)]">
                      {res.kind}
                    </span>
                    <p className="mt-1 font-medium">{res.title}</p>
                    {res.notes && (
                      <p className="mt-1 text-[var(--cg-text-muted)]">
                        {res.notes}
                      </p>
                    )}
                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-medium text-[var(--cg-primary)] hover:underline"
                      >
                        Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

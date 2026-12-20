"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  FileCode2,
  Layers,
  Play,
  Search,
  Terminal,
} from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import {
  DsaAndPrepPanel,
  ReferencesPanel,
  TutorialsPanel,
  type ChallengeRow,
  type DsaTopicRow,
  type ExerciseRow,
  type InterviewRow,
  type ReferenceRow,
  type TutorialRow,
} from "@/components/learning/practice-panels";
import { apiFetch } from "@/lib/api-client";

interface LessonSummary {
  id: string;
  slug: string;
  title: string;
}

interface ModuleSummary {
  id: string;
  title: string;
  topics?: Array<{ id: string; title: string }>;
  lessons: LessonSummary[];
}

interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  subCourses?: Array<{ id: string; title: string }>;
  modules: ModuleSummary[];
}

interface TrackSummary {
  id: string;
  title: string;
  description: string;
  courses: CourseSummary[];
}

interface ProgressRow {
  lessonId: string;
  status: string;
}

interface CareerPathResponse {
  roadmap: {
    id: string;
    title: string;
    roleSlug: string;
    roleTitle: string;
  } | null;
}

interface CareerDetailLevels {
  curriculum: {
    levels: Array<{
      id: string;
      levelNumber: number;
      title: string;
      purpose: string;
      courses: CourseSummary[];
    }>;
  } | null;
}

interface SkillRow {
  id: string;
  name: string;
  category: string;
  proficiency: string;
  evidenceScore: number;
}

interface BookmarkRow {
  id: string;
  targetType: string;
  title: string;
  href: string;
}

type HubTab =
  | "path"
  | "tutorials"
  | "references"
  | "dsa"
  | "library"
  | "skills"
  | "bookmarks";

interface LearningHubData {
  tutorials: TutorialRow[];
  references: ReferenceRow[];
  dsaTopics: DsaTopicRow[];
  challenges: ChallengeRow[];
  exercises: ExerciseRow[];
  interviews: InterviewRow[];
  stats: {
    tutorialsCount: number;
    referencesCount: number;
    dsaTopicsCount: number;
    challengesCount: number;
    solvedChallengesCount: number;
    solvedExercisesCount: number;
    interviewsCount: number;
  };
}

export default function CurriculumPage() {
  const [tab, setTab] = useState<HubTab>("path");
  const [searchQuery, setSearchQuery] = useState("");
  const [tracks, setTracks] = useState<TrackSummary[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, string>>({});
  const [roadmapRole, setRoadmapRole] = useState<{
    roleSlug: string;
    roleTitle: string;
  } | null>(null);
  const [levels, setLevels] = useState<
    NonNullable<CareerDetailLevels["curriculum"]>["levels"]
  >([]);
  const [openLevels, setOpenLevels] = useState<Record<number, boolean>>({
    1: true,
    2: true,
  });
  const [skillsData, setSkillsData] = useState<{
    skills: SkillRow[];
    summary: {
      completedLessons: number;
      passedQuizzes: number;
      bestAssessmentScore: number;
      submittedProjects: number;
      readinessBand: string;
    };
  } | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkRow[]>([]);
  const [hubData, setHubData] = useState<LearningHubData | null>(null);
  const [selectedRefTech, setSelectedRefTech] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const requestedTab =
      typeof window !== "undefined"
        ? (new URLSearchParams(window.location.search).get("tab") as HubTab | null)
        : null;
    Promise.all([
      apiFetch<{ tracks: TrackSummary[] }>("/api/curriculum"),
      apiFetch<{ progress: ProgressRow[] }>("/api/progress"),
      apiFetch<CareerPathResponse>("/api/roadmap"),
      apiFetch<NonNullable<typeof skillsData>>("/api/skills"),
      apiFetch<{ bookmarks: BookmarkRow[] }>("/api/bookmarks"),
      apiFetch<LearningHubData>("/api/learning/hub").catch(() => null),
    ])
      .then(async ([curr, prog, roadmapRes, skillsRes, bmRes, hubRes]) => {
        if (!active) return;
        setTracks(curr.tracks);
        const map: Record<string, string> = {};
        for (const row of prog.progress) {
          map[row.lessonId] = row.status;
        }
        setProgressMap(map);
        setSkillsData(skillsRes);
        setBookmarks(bmRes.bookmarks);
        if (hubRes) setHubData(hubRes);
        if (
          requestedTab &&
          ["path", "tutorials", "references", "dsa", "library", "skills", "bookmarks"].includes(
            requestedTab,
          )
        ) {
          setTab(requestedTab);
        }

        if (roadmapRes.roadmap?.roleSlug) {
          setRoadmapRole({
            roleSlug: roadmapRes.roadmap.roleSlug,
            roleTitle: roadmapRes.roadmap.roleTitle,
          });
          const detail = await apiFetch<CareerDetailLevels>(
            `/api/careers/${roadmapRes.roadmap.roleSlug}`,
          ).catch(() => null);
          if (active && detail?.curriculum?.levels) {
            setLevels(detail.curriculum.levels);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load Learning Hub.",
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

  const q = searchQuery.trim().toLowerCase();

  const allCourses = useMemo(
    () => tracks.flatMap((t) => t.courses),
    [tracks],
  );

  const featuredCourse = useMemo(() => {
    const firstLevelCourse = levels[0]?.courses[0];
    return firstLevelCourse ?? allCourses[0] ?? null;
  }, [levels, allCourses]);

  const featuredStats = useMemo(() => {
    if (!featuredCourse) return { pct: 0, nextLesson: null as LessonSummary | null };
    const lessons = featuredCourse.modules.flatMap((m) => m.lessons);
    const done = lessons.filter((l) => progressMap[l.id] === "completed").length;
    const pct = lessons.length > 0 ? Math.round((done / lessons.length) * 100) : 0;
    const nextLesson =
      lessons.find((l) => progressMap[l.id] === "in_progress") ??
      lessons.find((l) => progressMap[l.id] !== "completed") ??
      lessons[0] ??
      null;
    return { pct, nextLesson };
  }, [featuredCourse, progressMap]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner variant="loading" title="Loading Learning Hub..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-md">
        <StatusBanner
          variant="error"
          title="Could not load Learning Hub"
          description={error}
        />
      </div>
    );
  }

  const tabs: Array<{ id: HubTab; label: string; icon: typeof Layers }> = [
    { id: "path", label: "5-Level Path", icon: Layers },
    { id: "tutorials", label: "Tutorials", icon: BookOpen },
    { id: "references", label: "References", icon: FileCode2 },
    { id: "dsa", label: "DSA & Prep", icon: Terminal },
    { id: "library", label: "Library", icon: Code2 },
    { id: "skills", label: "Skills", icon: Award },
    { id: "bookmarks", label: "Saved", icon: Bookmark },
  ];

  function matchesCourse(course: CourseSummary) {
    if (!q) return true;
    return (
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q) ||
      course.modules.some(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.lessons.some((l) => l.title.toLowerCase().includes(q)),
      )
    );
  }

  function renderCourseCard(course: CourseSummary) {
    return (
      <div
        key={course.id}
        className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4"
      >
        <div className="flex items-center justify-between text-xs text-[var(--cg-text-muted)]">
          <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
            {course.difficulty}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {course.estimatedMinutes}m
          </span>
        </div>
        <h3 className="mt-2.5 font-title text-sm font-semibold text-[var(--cg-text)]">
          {course.title}
        </h3>
        <p className="mt-1 font-body text-xs text-[var(--cg-text-muted)]">
          {course.description}
        </p>

        <div className="mt-3 space-y-2.5">
          {course.modules.map((mod) => (
            <div key={mod.id}>
              <p className="font-label text-[11px] font-semibold uppercase tracking-wide text-[var(--cg-text-muted)]">
                {mod.title}
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {mod.lessons.map((lesson) => {
                  const status = progressMap[lesson.id] ?? "not_started";
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/lessons/${lesson.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-2 text-xs transition-colors hover:border-[var(--cg-emerald-accent)]"
                      >
                        <span className="flex min-w-0 items-center gap-2 font-medium">
                          <BookOpen
                            className="h-3.5 w-3.5 shrink-0 text-[var(--cg-primary)]"
                            aria-hidden="true"
                          />
                          <span className="truncate">{lesson.title}</span>
                        </span>
                        {status === "completed" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--cg-success)]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </span>
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--cg-text-muted)]" aria-hidden="true" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      {/* Contextual Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            aria-label="Back to Home Dashboard"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-headline text-lg font-bold text-[var(--cg-text)]">
              Learning Hub
            </h1>
            <p className="font-body truncate text-xs text-[var(--cg-text-muted)]">
              {roadmapRole?.roleTitle ?? "Structured CS Curriculum"}
            </p>
          </div>
        </div>

        <Link
          href="/careers"
          className="shrink-0 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 font-label text-xs font-semibold text-[var(--cg-primary)]"
        >
          Careers
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-[var(--cg-text-muted)]"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search courses, modules, and lessons"
          placeholder="Search courses, modules, lessons..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)]/95 py-2.5 pl-10 pr-4 font-body text-sm text-[var(--cg-text)] shadow-xs"
        />
      </div>

      {/* Filter Pills */}
      <div
        role="tablist"
        aria-label="Learning Hub sections"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const selected = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-xs font-semibold transition-colors ${
                selected
                  ? "bg-[var(--cg-cta-dark-bg)] text-[var(--cg-cta-dark-text)]"
                  : "border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Featured Active Course Card */}
      {featuredCourse &&
        tab !== "skills" &&
        tab !== "bookmarks" &&
        tab !== "references" &&
        tab !== "dsa" && (
        <article className="flex flex-col gap-3 rounded-[24px] bg-[var(--cg-hero-bg)] p-5 text-[var(--cg-hero-text)] shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[var(--cg-hero-accent)]">
              <Code2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-label text-[11px] font-semibold uppercase tracking-wider text-[var(--cg-hero-accent)]">
                In Progress
              </span>
              <h2 className="font-headline truncate text-lg font-bold">
                {featuredCourse.title}
              </h2>
              <p className="font-body text-xs text-[var(--cg-hero-muted)]">
                {featuredStats.pct}% complete · {featuredCourse.estimatedMinutes}m
              </p>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              style={{ width: `${featuredStats.pct}%` }}
              className="h-full rounded-full bg-[var(--cg-emerald-accent)]"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-body truncate text-xs text-[var(--cg-hero-accent)]">
              {featuredStats.nextLesson
                ? `Next: ${featuredStats.nextLesson.title}`
                : "Browse modules below"}
            </span>
            {featuredStats.nextLesson && (
              <Link
                href={`/lessons/${featuredStats.nextLesson.id}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--cg-mint-glow)] px-4 py-2 font-label text-xs font-semibold text-[var(--cg-on-mint)]"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Resume Lesson
              </Link>
            )}
          </div>
        </article>
      )}

      {/* TAB: 5-Level Path */}
      {tab === "path" && (
        <div className="space-y-3">
          {!roadmapRole || levels.length === 0 ? (
            <StatusBanner
              variant="empty"
              title="No active 5-level career path yet"
              description="Open Explore Careers to pick a target role and unlock your 5-level curriculum."
              action={
                <Link
                  href="/careers"
                  className="inline-block rounded-full bg-[var(--cg-primary)] px-4 py-2 text-xs font-semibold text-[var(--cg-on-primary)]"
                >
                  Explore Careers
                </Link>
              }
            />
          ) : (
            levels.map((lvl) => {
              const isOpen = Boolean(openLevels[lvl.levelNumber]);
              const visibleCourses = lvl.courses.filter(matchesCourse);
              if (q && visibleCourses.length === 0) return null;
              return (
                <section
                  key={lvl.id}
                  className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenLevels((prev) => ({
                        ...prev,
                        [lvl.levelNumber]: !isOpen,
                      }))
                    }
                    className="flex w-full items-center justify-between gap-2 p-4 text-left"
                  >
                    <div className="min-w-0">
                      <h2 className="font-headline text-sm font-bold text-[var(--cg-text)]">
                        {lvl.title}
                      </h2>
                      <p className="mt-0.5 truncate font-body text-xs text-[var(--cg-text-muted)]">
                        {lvl.purpose}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="space-y-3 border-t border-[var(--cg-border)] p-4">
                      {visibleCourses.map((course) => renderCourseCard(course))}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* TAB: Tutorials (25 Technology Tracks) */}
      {tab === "tutorials" && hubData && (
        <TutorialsPanel
          tutorials={hubData.tutorials.filter(
            (t) => !q || `${t.title} ${t.summary} ${t.slug}`.toLowerCase().includes(q),
          )}
          onSelectTechReference={(techSlug) => {
            setSelectedRefTech(techSlug);
            setTab("references");
          }}
        />
      )}

      {/* TAB: Searchable Programming Reference Library */}
      {tab === "references" && hubData && (
        <ReferencesPanel
          references={hubData.references.filter(
            (r) =>
              !q ||
              `${r.title} ${r.technologyName} ${r.category} ${r.syntaxSignature} ${r.description}`
                .toLowerCase()
                .includes(q),
          )}
          selectedTech={selectedRefTech}
          onSelectTech={setSelectedRefTech}
        />
      )}

      {/* TAB: DSA Topics, Executable Challenges, Exercises & Interview Prep */}
      {tab === "dsa" && hubData && (
        <DsaAndPrepPanel
          dsaTopics={hubData.dsaTopics.filter(
            (t) => !q || `${t.title} ${t.summary} ${t.slug}`.toLowerCase().includes(q),
          )}
          challenges={hubData.challenges.filter(
            (c) =>
              !q ||
              `${c.title} ${c.dsaTopicSlug} ${c.problemStatement}`.toLowerCase().includes(q),
          )}
          exercises={hubData.exercises.filter(
            (ex) => !q || `${ex.prompt} ${ex.tutorialSlug}`.toLowerCase().includes(q),
          )}
          interviews={hubData.interviews.filter(
            (iq) =>
              !q ||
              `${iq.question} ${iq.domainName} ${iq.answerSummary}`.toLowerCase().includes(q),
          )}
        />
      )}

      {/* TAB: Course Library */}
      {tab === "library" && (
        <div className="space-y-4">
          {tracks.map((track) => {
            const visible = track.courses.filter(matchesCourse);
            if (visible.length === 0) return null;
            return (
              <section
                key={track.id}
                className="space-y-3 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 shadow-xs"
              >
                <div>
                  <h2 className="font-headline text-base font-bold">{track.title}</h2>
                  <p className="text-xs text-[var(--cg-text-muted)]">
                    {track.description}
                  </p>
                </div>
                {visible.map((course) => renderCourseCard(course))}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB: Skills Intelligence */}
      {tab === "skills" && skillsData && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
              <p className="text-xs text-[var(--cg-text-muted)]">Readiness</p>
              <p className="mt-1 font-headline text-base font-bold capitalize text-[var(--cg-primary)]">
                {skillsData.summary.readinessBand.replace("_", " ")}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
              <p className="text-xs text-[var(--cg-text-muted)]">Quizzes Passed</p>
              <p className="mt-1 font-headline text-base font-bold">
                {skillsData.summary.passedQuizzes}
              </p>
            </div>
            {hubData && (
              <>
                <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
                  <p className="text-xs text-[var(--cg-text-muted)]">Challenges Solved</p>
                  <p className="mt-1 font-headline text-base font-bold text-[var(--cg-success)]">
                    {hubData.stats.solvedChallengesCount}/{hubData.stats.challengesCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5">
                  <p className="text-xs text-[var(--cg-text-muted)]">Exercises Solved</p>
                  <p className="mt-1 font-headline text-base font-bold">
                    {hubData.stats.solvedExercisesCount}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            {skillsData.skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5"
              >
                <div>
                  <p className="text-[11px] text-[var(--cg-text-muted)]">
                    {skill.category}
                  </p>
                  <p className="font-title text-sm font-semibold">{skill.name}</p>
                </div>
                <span className="rounded-full bg-[var(--cg-mint-glow)] px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize text-[var(--cg-on-mint)]">
                  {skill.proficiency.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: Bookmarks */}
      {tab === "bookmarks" && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <StatusBanner
              variant="empty"
              title="No saved bookmarks"
              description="Bookmark careers or lessons to keep quick links here."
            />
          ) : (
            bookmarks.map((bm) => (
              <Link
                key={bm.id}
                href={bm.href}
                className="flex items-center justify-between rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-4 hover:border-[var(--cg-emerald-accent)]"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase text-[var(--cg-primary)]">
                    {bm.targetType}
                  </span>
                  <p className="font-title text-sm font-semibold">{bm.title}</p>
                </div>
                <Bookmark className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

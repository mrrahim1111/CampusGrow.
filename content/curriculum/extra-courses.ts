import type { LessonContentPayload } from "@/server/db/schema";

export interface ExtraCourseSeed {
  trackSlug: string;
  trackTitle: string;
  trackDescription: string;
  trackOrder: number;
  course: {
    slug: string;
    title: string;
    description: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    estimatedMinutes: number;
    sortOrder: number;
    objectives: string[];
    skillsCovered: string[];
    technologies: string[];
    prerequisites: string[];
    subCourses: Array<{
      slug: string;
      title: string;
      description: string;
      sortOrder: number;
      modules: Array<{
        slug: string;
        title: string;
        sortOrder: number;
        topics: Array<{
          slug: string;
          title: string;
          description: string;
          sortOrder: number;
          lesson: {
            slug: string;
            title: string;
            sortOrder: number;
            resources: Array<{
              kind: "video" | "pdf" | "article" | "docs" | "flashcard" | "exercise";
              title: string;
              url?: string;
              notes?: string;
            }>;
            content: LessonContentPayload;
          };
        }>;
      }>;
    }>;
  };
}

function q(
  id: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
) {
  const keys = ["a", "b", "c", "d"] as const;
  return {
    id,
    prompt,
    options: options.map((label, idx) => ({ key: keys[idx]!, label })),
    correctOptionKey: keys[correctIndex]!,
    explanation,
  };
}

export const EXTRA_REUSABLE_COURSES: ExtraCourseSeed[] = [
  {
    trackSlug: "cs-foundations",
    trackTitle: "Computer Science & Engineering Foundations",
    trackDescription:
      "Focused, single-topic lessons covering HTTP, validation, security, data structures, Python, and relational databases.",
    trackOrder: 1,
    course: {
      slug: "python-programming",
      title: "Python Programming",
      description:
        "Reusable foundational Python course shared across AI Engineers, Data Engineers, Backend Developers, and Automation Engineers.",
      difficulty: "beginner",
      estimatedMinutes: 120,
      sortOrder: 4,
      objectives: [
        "Write clean, modular Python functions and handle arguments safely.",
        "Apply dictionaries, sets, and comprehensions for fast data processing.",
        "Use exceptions and context managers to build reliable scripts.",
      ],
      skillsCovered: ["python", "data-structures"],
      technologies: ["Python 3.12", "pytest"],
      prerequisites: ["Basic logical thinking"],
      subCourses: [
        {
          slug: "python-fundamentals",
          title: "Python Fundamentals",
          description: "Core syntax, functions, scope, and built-in collections.",
          sortOrder: 1,
          modules: [
            {
              slug: "python-functions-module",
              title: "Functions",
              sortOrder: 1,
              topics: [
                {
                  slug: "function-declaration-and-arguments",
                  title: "Function Declaration & Arguments",
                  description: "Positional, keyword, and default arguments without mutable traps.",
                  sortOrder: 1,
                  lesson: {
                    slug: "python-function-declaration",
                    title: "Python Function Declaration & Default Arguments",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Official Python Tutorial — Defining Functions",
                        url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions",
                      },
                      {
                        kind: "exercise",
                        title: "Practice: Refactor a script into typed helper functions",
                        notes: "Try writing a pure function in CampusGrow Studio using the Python 3.12 runtime.",
                      },
                    ],
                    content: {
                      whatItIs:
                        "A Python function is a reusable block of code defined with `def` that accepts explicit parameters and returns a computed result.",
                      whyItExists:
                        "Repeating the same logic across scripts creates bugs when requirements change. Functions isolate behavior into small, testable units.",
                      analogy:
                        "A function is like a labeled kitchen appliance: you feed in ingredients (arguments) and receive a predictable output (return value) without rewiring the motor each time.",
                      howItIsUsed:
                        "Declare parameters with type hints, pass positional or keyword arguments, and avoid mutable default values like `items=[]` (use `items: list[str] | None = None` instead).",
                      productionContext:
                        "Mutable default arguments in Python are evaluated once when the function is defined—not on every call—which causes state to leak across calls in web servers.",
                      codeExamples: [
                        {
                          language: "python",
                          title: "Safe default argument pattern in Python",
                          code: `def add_skill(skill: str, existing: list[str] | None = None) -> list[str]:\n    result = list(existing) if existing is not None else []\n    result.append(skill)\n    return result`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why should you avoid def f(items=[]): in Python?", ["Lists are illegal in functions", "The default list is shared across all calls", "Python raises a SyntaxError", "It slows down CSS"], 1, "Default arguments are evaluated once at function definition time."),
                        q("q2", "Which keyword defines a standard function in Python?", ["function", "def", "fn", "proc"], 1, "`def` introduces a Python function definition."),
                        q("q3", "What is the safe alternative to a mutable default list?", ["None, initialized inside the function body", "A global variable", "A tuple of strings only", "Ignoring type hints"], 0, "Using `None` creates a fresh list on each call."),
                        q("q4", "What do keyword arguments improve at call sites?", ["Clarity and resilience to parameter order mistakes", "Disk encryption", "SQL index speed", "Browser FPS"], 0, "Named arguments make multi-parameter calls self-documenting."),
                        q("q5", "What does a Python function return if it has no return statement?", ["0", "False", "None", "Empty string"], 2, "Functions without an explicit return value evaluate to `None`."),
                      ],
                    },
                  },
                },
                {
                  slug: "lambda-functions",
                  title: "Lambda Functions",
                  description: "Anonymous single-expression functions for sorting and key callbacks.",
                  sortOrder: 2,
                  lesson: {
                    slug: "python-lambda-functions",
                    title: "Lambda Functions in Python",
                    sortOrder: 2,
                    resources: [
                      {
                        kind: "docs",
                        title: "Python Docs — Lambda Expressions",
                        url: "https://docs.python.org/3/tutorial/controlflow.html#lambda-expressions",
                      },
                      {
                        kind: "flashcard",
                        title: "Key distinction: lambda vs def",
                        notes: "Use lambda only for short inline key functions; prefer def for anything named or multi-line.",
                      },
                    ],
                    content: {
                      whatItIs:
                        "A lambda function is a small, anonymous, single-expression Python function written inline as `lambda params: expression`.",
                      whyItExists:
                        "When passing a tiny sorting or key-extraction callback (like `sorted(roles, key=lambda r: r['score'])`), writing a separate multi-line `def` adds unnecessary boilerplate.",
                      analogy:
                        "A lambda is a sticky-note instruction handed directly to `sorted()` for one quick job, rather than writing a full manual.",
                      howItIsUsed:
                        "Use `lambda` inline as the `key=` argument to `sorted()`, `min()`, or `max()`. Avoid assigning lambdas to variables (`f = lambda x: ...`)—use `def` instead so tracebacks have readable names.",
                      productionContext:
                        "PEP 8 explicitly discourages assigning lambdas to variables because stack traces show `<lambda>` instead of a descriptive function name during production debugging.",
                      codeExamples: [
                        {
                          language: "python",
                          title: "Sorting career matches with lambda key",
                          code: `suggestions = [\n    {"role": "Data Engineer", "score": 82},\n    {"role": "AI Engineer", "score": 94},\n]\nranked = sorted(suggestions, key=lambda item: item["score"], reverse=True)`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "How many expressions can a Python lambda body contain?", ["Unlimited statements", "A single expression", "Two return statements", "Only print calls"], 1, "Lambdas are restricted to one expression whose value is implicitly returned."),
                        q("q2", "Where are lambdas most idiomatic in Python?", ["As key= callbacks in sorted(), min(), or max()", "Replacing all class methods", "Writing 50-line business logic", "Database migrations"], 0, "Inline sorting/filtering keys are the cleanest use case."),
                        q("q3", "Why does PEP 8 recommend def instead of naming a lambda (f = lambda x: ...)?", ["def gives readable function names in stack traces and docstrings", "Lambdas cannot take arguments", "Lambdas run slower by 100x", "f = lambda is a syntax error"], 0, "Named def functions preserve clear debugging tracebacks."),
                        q("q4", "Does a lambda require the return keyword?", ["Yes", "No, the expression result is returned automatically", "Only with 2+ arguments", "Only in Python 2"], 1, "Adding `return` inside a lambda is a syntax error."),
                        q("q5", "Which parameter list is valid in a lambda?", ["lambda a, b: a + b", "lambda (a): return a", "def lambda a: a", "lambda {a}: a"], 0, "`lambda a, b: a + b` is valid syntax."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "applied-engineering",
    trackTitle: "Full-Stack, Cloud & AI Engineering",
    trackDescription:
      "Focused lessons on Next.js, applied AI/LLM pipelines, data engineering, and isolated execution.",
    trackOrder: 2,
    course: {
      slug: "applied-ai-and-llm-systems",
      title: "Applied AI & Structured LLM Systems",
      description:
        "Design server-side AI adapters, Ollama local model workflows, schema-validated outputs, and rate-limited pipelines.",
      difficulty: "advanced",
      estimatedMinutes: 90,
      sortOrder: 3,
      objectives: [
        "Run AI models behind server-side adapters without exposing keys.",
        "Validate structured JSON outputs from local Ollama or hosted models with Zod.",
        "Enforce per-user quotas and honest provider-unavailable handling.",
      ],
      skillsCovered: ["llm-systems", "http-apis", "app-security"],
      technologies: ["Ollama", "Zod", "TypeScript"],
      prerequisites: ["python-programming", "http-and-backend-foundations"],
      subCourses: [
        {
          slug: "llm-architecture",
          title: "Production LLM Architecture",
          description: "Adapters, structured validation, and local open-weight runtimes.",
          sortOrder: 1,
          modules: [
            {
              slug: "ollama-and-validation",
              title: "Local Runtimes & Output Validation",
              sortOrder: 1,
              topics: [
                {
                  slug: "ollama-structured-generation",
                  title: "Zero-Paid-API Generation with Ollama",
                  description: "Using open-weight local models safely behind Zod schemas and admin review.",
                  sortOrder: 1,
                  lesson: {
                    slug: "ollama-structured-outputs",
                    title: "Zero-Paid-API AI Architecture with Ollama",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Ollama REST API Reference",
                        url: "https://github.com/ollama/ollama/blob/main/docs/api.md",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Ollama is a local model runtime that serves open-weight LLMs (such as Llama or Qwen) over a local HTTP API on your own machine or server without requiring paid external AI tokens.",
                      whyItExists:
                        "Students and administrators shouldn't hit paywalls just to draft curriculum outlines or test structured AI pipelines—and published curricula must keep working even when AI runtimes are offline.",
                      analogy:
                        "Using Ollama behind an adapter is like having an on-campus generator: it powers drafting locally when switched on, and the campus lights (published courses) stay on independently if it is turned off.",
                      howItIsUsed:
                        "The Next.js server sends a staged prompt with `format: 'json'` to `OLLAMA_BASE_URL/api/generate`, parses the JSON with Zod, saves the draft in `curriculum_generation_jobs`, and requires admin approval before publishing.",
                      productionContext:
                        "Never require Ollama for ordinary student course reading, never auto-publish unreviewed AI output, and return an explicit `503` notice when Ollama is unreachable.",
                      codeExamples: [
                        {
                          language: "typescript",
                          title: "Validating Ollama JSON output with Zod",
                          code: `const parsed = curriculumDraftSchema.safeParse(JSON.parse(rawResponse));\nif (!parsed.success) {\n  throw new AppError("PROVIDER_UNAVAILABLE", "Model output failed schema validation.", 502);\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why should published curricula never depend on Ollama being online?", ["Students must be able to study reliably even if the AI runtime is stopped", "Ollama only runs in browsers", "SQL requires Ollama", "CSS stops working"], 0, "Published data lives in PostgreSQL and works independently."),
                        q("q2", "What must happen before an AI-generated curriculum draft goes live to students?", ["Immediate auto-publish", "Zod validation plus human administrator review and approval", "Skip database storage", "Send directly from the browser"], 1, "Validation + admin review protects educational quality."),
                        q("q3", "Where should OLLAMA_BASE_URL be configured and called?", ["Inside React Client Components", "Exclusively on the server inside server/ai/", "In localStorage", "In URL query strings"], 1, "Internal AI endpoints stay strictly server-side."),
                        q("q4", "Why generate large curricula in stages rather than one giant prompt?", ["Smaller stages are easier to validate, retry, and review accurately", "JSON forbids nested objects", "Node limits strings to 100 chars", "PostgreSQL requires 1 prompt per row"], 0, "Staged generation prevents truncated outputs and schema errors."),
                        q("q5", "What status should be returned if Ollama is not running locally?", ["Fake random courses", "An honest 503 unavailable message", "200 OK empty array", "Crash the server"], 1, "Truthful status tells admins exactly why generation paused."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "applied-engineering",
    trackTitle: "Full-Stack, Cloud & AI Engineering",
    trackDescription:
      "Focused lessons on Next.js, applied AI/LLM pipelines, data engineering, and isolated execution.",
    trackOrder: 2,
    course: {
      slug: "data-pipelines-and-warehousing",
      title: "Data Pipelines & Warehousing",
      description:
        "Build idempotent ETL/ELT workflows, schema contracts, and reliable analytical tables.",
      difficulty: "intermediate",
      estimatedMinutes: 85,
      sortOrder: 4,
      objectives: [
        "Design idempotent ingestion pipelines that survive retries.",
        "Separate raw staging tables from validated warehouse models.",
      ],
      skillsCovered: ["etl-pipelines", "data-modeling", "sql-postgres"],
      technologies: ["Python", "PostgreSQL", "SQL"],
      prerequisites: ["python-programming", "relational-databases-postgresql"],
      subCourses: [
        {
          slug: "pipeline-reliability",
          title: "Reliable Ingestion & Warehousing",
          description: "Idempotency, schema contracts, and analytical modeling.",
          sortOrder: 1,
          modules: [
            {
              slug: "idempotent-ingestion",
              title: "Idempotent ETL Design",
              sortOrder: 1,
              topics: [
                {
                  slug: "idempotent-upserts",
                  title: "Idempotent Ingestion & Upserts",
                  description: "Ensuring retries never duplicate warehouse rows.",
                  sortOrder: 1,
                  lesson: {
                    slug: "idempotent-etl-upserts",
                    title: "Idempotent Ingestion & Upserts",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "PostgreSQL Docs — INSERT ... ON CONFLICT",
                        url: "https://www.postgresql.org/docs/current/sql-insert.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "An idempotent data pipeline produces the exact same target table state whether a job runs once or is retried multiple times after a network failure.",
                      whyItExists:
                        "Distributed networks fail and background workers retry automatically. Non-idempotent `INSERT` jobs create duplicate rows and inflated analytics.",
                      analogy:
                        "Idempotency is like an elevator call button: pressing it five times still calls the elevator once, rather than summoning five elevators.",
                      howItIsUsed:
                        "Define natural unique constraints on target tables and load batches using `INSERT ... ON CONFLICT (natural_key) DO UPDATE` inside atomic transactions.",
                      productionContext:
                        "Always pair upserts with a dead-letter or quarantine log for malformed records so one bad CSV row doesn't silently corrupt or stall an entire batch.",
                      codeExamples: [
                        {
                          language: "sql",
                          title: "Idempotent upsert in PostgreSQL",
                          code: `INSERT INTO daily_metrics (metric_date, role_slug, completions)\nVALUES ('2026-12-18', 'data-engineer', 14)\nON CONFLICT (metric_date, role_slug)\nDO UPDATE SET completions = EXCLUDED.completions;`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What does an idempotent pipeline guarantee on retry?", ["Twice as many rows", "Identical final target state with zero duplicates", "Faster CSS", "Disabled indexes"], 1, "Re-running a batch yields the same state."),
                        q("q2", "Which PostgreSQL clause enables atomic upserts?", ["ON CONFLICT DO UPDATE", "DROP TABLE", "ORDER BY", "GROUP BY"], 0, "ON CONFLICT handles insert-or-update safely."),
                        q("q3", "What prerequisite must exist for ON CONFLICT (col) to work?", ["A UNIQUE constraint or unique index on that column set", "A React component", "A foreign key only", "No primary key"], 0, "Postgres needs a unique constraint to detect conflicts."),
                        q("q4", "How should malformed rows be handled during batch ingestion?", ["Silently drop them with no log", "Record them in a quarantine/error log for review", "Duplicate valid rows", "Disable schema checks"], 1, "Quarantining makes data quality issues visible."),
                        q("q5", "Why wrap batch loads in a transaction?", ["So partial batch failures roll back cleanly", "To bypass disk storage", "To avoid SQL", "To remove timestamps"], 0, "Transactions keep batch state consistent."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "applied-engineering",
    trackTitle: "Full-Stack, Cloud & AI Engineering",
    trackDescription:
      "Focused lessons on Next.js, applied AI/LLM pipelines, data engineering, and isolated execution.",
    trackOrder: 2,
    course: {
      slug: "capstone-and-career-readiness",
      title: "Capstone Systems & Career Readiness",
      description:
        "Level 5 integration course covering production portfolios, architecture decision records, testing, and system design review.",
      difficulty: "advanced",
      estimatedMinutes: 90,
      sortOrder: 5,
      objectives: [
        "Document architectural tradeoffs cleanly via ADRs.",
        "Verify production readiness with automated tests, security checks, and portfolio evidence.",
      ],
      skillsCovered: ["system-design", "testing-qa", "git-workflow"],
      technologies: ["Vitest", "Playwright", "Git", "Architecture Docs"],
      prerequisites: ["isolated-cloud-execution"],
      subCourses: [
        {
          slug: "professional-readiness",
          title: "Portfolio, Testing & System Design",
          description: "Preparing verified work for industry engineering roles.",
          sortOrder: 1,
          modules: [
            {
              slug: "architecture-and-verification",
              title: "Architecture & Release Verification",
              sortOrder: 1,
              topics: [
                {
                  slug: "adrs-and-verification",
                  title: "Architecture Decision Records & Release Checks",
                  description: "Communicating tradeoffs and verifying systems before shipping.",
                  sortOrder: 1,
                  lesson: {
                    slug: "architecture-decisions-and-verification",
                    title: "Architecture Decision Records & Release Verification",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "article",
                        title: "Documenting Architecture Decisions (ADR format)",
                        notes: "See docs/decisions/0001-tech-stack.md in CampusGrow for a live example.",
                      },
                    ],
                    content: {
                      whatItIs:
                        "An Architecture Decision Record (ADR) is a concise document capturing a key technical choice, its context, alternatives considered, and its tradeoffs—paired with automated release verification before shipping.",
                      whyItExists:
                        "Senior engineers are evaluated not only on writing code, but on justifying why a stack, database constraint, or isolation boundary was chosen and proving it works under automated checks.",
                      analogy:
                        "An ADR is like a flight log + pre-flight checklist: it records why the route was chosen and verifies every instrument before takeoff.",
                      howItIsUsed:
                        "Write a short ADR (`Context`, `Decision`, `Consequences`) in `docs/decisions/`, then run `typecheck`, `lint`, unit/integration tests, E2E journeys, and production builds before claiming completion.",
                      productionContext:
                        "Never claim a feature, test, or migration works unless you actually ran the check after your final edit and observed it pass.",
                      codeExamples: [
                        {
                          language: "bash",
                          title: "Pre-release verification checklist",
                          code: `npm run typecheck && npm run lint && npm run test && npm run build`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What three core sections belong in every ADR?", ["Context, Decision, Consequences", "CSS, HTML, Images", "Passwords, Keys, Tokens", "Only file sizes"], 0, "ADRs capture why a choice was made and its tradeoffs."),
                        q("q2", "When can a feature be reported as verified?", ["Before writing tests", "Only after running checks after the final edit and observing them pass", "After reading documentation", "On draft creation"], 1, "Truthful engineering requires observed verification."),
                        q("q3", "Why run production build (`next build`) in addition to `tsc --noEmit`?", ["`next build` catches bundling, route, and Server/Client boundary errors", "tsc runs CSS animations", "next build skips TypeScript", "They are identical"], 0, "Static/dynamic route compilation catches issues typecheck alone misses."),
                        q("q4", "What belongs in a strong engineering portfolio?", ["Verified projects with problem statement, architecture, and passing tests", "Broken placeholders", "Hardcoded fake metrics", "Committed .env secrets"], 0, "Real working projects and clear tradeoff notes stand out."),
                        q("q5", "Why separate development, staging, and production checklists?", ["To test migrations and backups safely before real users see changes", "To duplicate bugs", "To skip reviews", "To avoid version control"], 0, "Staged verification catches release risks early."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
];

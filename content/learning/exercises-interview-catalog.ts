export interface SeedInteractiveExercise {
  tutorialSlug: string;
  exerciseType: "output_prediction" | "fill_blank" | "debug_fix" | "mcq";
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  codeSnippet: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
  sortOrder: number;
}

export const INTERACTIVE_EXERCISES_SEED: SeedInteractiveExercise[] = [
  {
    tutorialSlug: "python",
    exerciseType: "output_prediction",
    difficulty: "easy",
    prompt: "What does this Python slicing & list alias snippet print?",
    codeSnippet: `a = [1, 2, 3]\nb = a\nb.append(4)\nprint(len(a))`,
    options: ["3", "4", "Error", "[1, 2, 3]"],
    correctAnswer: "4",
    hint: "Does `b = a` copy the list or point to the same object?",
    explanation: "`b = a` copies the reference, not the list elements. Mutating `b` mutates the same underlying list `a` (len 4).",
    sortOrder: 1,
  },
  {
    tutorialSlug: "python",
    exerciseType: "fill_blank",
    difficulty: "easy",
    prompt: "Fill the blank to filter only even numbers using a Python comprehension:",
    codeSnippet: `evens = [x for x in range(10) ___ x % 2 == 0]`,
    options: ["if", "where", "when", "filter"],
    correctAnswer: "if",
    hint: "Python comprehensions use the standard conditional keyword after the `for` clause.",
    explanation: "Python comprehension syntax places `if <condition>` at the end: `[x for x in iterable if cond]`.",
    sortOrder: 2,
  },
  {
    tutorialSlug: "javascript",
    exerciseType: "output_prediction",
    difficulty: "medium",
    prompt: "Predict the exact console output order of this JS event loop snippet:",
    codeSnippet: `console.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");`,
    options: ["A B C D", "A D B C", "A D C B", "A C D B"],
    correctAnswer: "A D C B",
    hint: "Synchronous code finishes first, then microtasks (Promises), then macrotasks (setTimeout).",
    explanation: "Synchronous `A`, `D` execute immediately; then microtask queue prints `C`; then timer macrotask prints `B`.",
    sortOrder: 3,
  },
  {
    tutorialSlug: "sql",
    exerciseType: "mcq",
    difficulty: "medium",
    prompt: "Which SQL clause filters groups *after* `COUNT(*)` / `SUM(...)` aggregations are computed?",
    codeSnippet: `SELECT department, COUNT(*) FROM employees GROUP BY department ___ COUNT(*) > 5;`,
    options: ["WHERE", "HAVING", "FILTER", "LIMIT"],
    correctAnswer: "HAVING",
    hint: "`WHERE` runs before grouping; another keyword filters aggregated rows.",
    explanation: "`HAVING` filters grouped rows after `GROUP BY` and aggregate calculations finish.",
    sortOrder: 4,
  },
  {
    tutorialSlug: "dsa",
    exerciseType: "debug_fix",
    difficulty: "medium",
    prompt: "Why can `mid = (lo + hi) / 2` fail in 32-bit languages, and how is it prevented?",
    codeSnippet: `int mid = (lo + hi) / 2; // may overflow when lo + hi > INT_MAX`,
    options: [
      "int mid = lo + (hi - lo) / 2;",
      "int mid = (lo - hi) / 2;",
      "int mid = lo * 2 + hi;",
      "int mid = hi / 2;",
    ],
    correctAnswer: "int mid = lo + (hi - lo) / 2;",
    hint: "Compute the difference first before dividing by 2.",
    explanation: "`lo + (hi - lo) / 2` computes the exact same midpoint without overflowing `lo + hi`.",
    sortOrder: 5,
  },
];

export interface SeedInterviewQuestion {
  domainSlug: string;
  domainName: string;
  difficulty: "easy" | "medium" | "hard";
  question: string;
  answerSummary: string;
  keyPoints: string[];
  codeExample?: string;
  followUps: string[];
  tags: string[];
  sortOrder: number;
}

export const INTERVIEW_QUESTIONS_SEED: SeedInterviewQuestion[] = [
  {
    domainSlug: "programming",
    domainName: "Programming",
    difficulty: "easy",
    question: "Pass-by-value vs Pass-by-object-reference: how do Python and JavaScript pass function arguments?",
    answerSummary: "Both pass object references by value — mutating a passed list/object changes the caller's object, while reassigning the parameter variable only rebinds the local copy.",
    keyPoints: [
      "Primitives (numbers, strings, booleans) are immutable in JS/Python.",
      "Arrays/objects/dicts share the heap reference when passed into functions.",
      "Reassigning `param = newObj` inside a function does not overwrite the caller variable.",
    ],
    followUps: ["How do you make a shallow vs deep copy cleanly?"],
    tags: ["Memory Model", "Foundations"],
    sortOrder: 1,
  },
  {
    domainSlug: "dsa",
    domainName: "Data Structures & Algorithms",
    difficulty: "medium",
    question: "Compare Hash Table vs Balanced BST (e.g. HashMap vs TreeMap/SortedDict). When do you choose each?",
    answerSummary: "Hash tables offer O(1) average point lookup without ordering; Balanced BSTs guarantee worst-case O(log N) lookup plus sorted order and fast range queries (`lower_bound`).",
    keyPoints: [
      "Use HashMap for Two-Sum, grouping, caching, and frequency maps.",
      "Use Balanced BST / Heap when you need min/max, sorted iteration, or range splits.",
    ],
    followUps: ["How are hash collisions handled (chaining vs open addressing)?"],
    tags: ["Complexity", "Data Structures"],
    sortOrder: 2,
  },
  {
    domainSlug: "oop",
    domainName: "Object-Oriented Programming",
    difficulty: "medium",
    question: "Explain SOLID's Dependency Inversion Principle and why it makes code easier to unit test.",
    answerSummary: "High-level business logic should depend on abstractions/interfaces rather than concrete database or HTTP clients, allowing tests to swap real network calls for fast deterministic fakes.",
    keyPoints: [
      "Decouple payment/AI/storage interfaces from vendor SDK implementations.",
      "Inject dependencies via constructor or factory arguments.",
    ],
    followUps: ["How does composition over inheritance prevent brittle class hierarchies?"],
    tags: ["OOP", "Clean Architecture"],
    sortOrder: 3,
  },
  {
    domainSlug: "dbms",
    domainName: "DBMS & SQL",
    difficulty: "medium",
    question: "What are ACID properties, and how does a B-Tree index speed up SQL queries while affecting writes?",
    answerSummary: "ACID (Atomicity, Consistency, Isolation, Durability) ensures reliable database transactions. B-Tree indexes cut SELECT scans from O(N) to O(log N) at the cost of extra disk space and slightly slower INSERT/UPDATE maintenance.",
    keyPoints: [
      "Index columns frequently used in WHERE, JOIN, and ORDER BY.",
      "Avoid over-indexing write-heavy append logs.",
    ],
    followUps: ["Explain N+1 queries and how a JOIN or batch IN clause solves them."],
    tags: ["SQL", "Databases"],
    sortOrder: 4,
  },
  {
    domainSlug: "os",
    domainName: "Operating Systems",
    difficulty: "medium",
    question: "Process vs Thread vs Async Event Loop: how do memory isolation and context switching differ?",
    answerSummary: "Processes have isolated virtual address spaces (safer, heavier context switch); threads share process heap (lighter switch, requires locks/mutexes); an event loop multiplexes non-blocking I/O on one thread without lock contention.",
    keyPoints: [
      "Use Worker Threads / separate processes for CPU-bound work.",
      "Use non-blocking async I/O for high-concurrency network APIs.",
    ],
    followUps: ["What four conditions are required for a Deadlock?"],
    tags: ["Concurrency", "OS"],
    sortOrder: 5,
  },
  {
    domainSlug: "cn",
    domainName: "Computer Networks",
    difficulty: "medium",
    question: "Walk through what happens from typing https://campusgrow.app until the first byte renders (DNS, TCP, TLS, HTTP).",
    answerSummary: "Browser resolves IP via DNS cache/resolver, opens a TCP 3-way handshake (SYN -> SYN-ACK -> ACK), negotiates TLS 1.3 encryption keys, then exchanges HTTP/2 requests and streams responses.",
    keyPoints: [
      "TCP vs UDP trade-offs: ordering/reliability vs low-latency streaming.",
      "TLS 1.3 completes key exchange + cert verification in 1 RTT.",
    ],
    followUps: ["How do CDN edge nodes reduce TTFB latency globally?"],
    tags: ["HTTP", "TLS", "Networking"],
    sortOrder: 6,
  },
  {
    domainSlug: "swe",
    domainName: "Software Engineering",
    difficulty: "easy",
    question: "Unit tests vs Integration tests vs E2E tests: how do you balance test coverage for a web app?",
    answerSummary: "Follow the testing pyramid: fast isolated unit tests verify pure business logic/validation, integration tests verify API + database queries, and focused E2E checks verify critical user journeys like auth & checkout.",
    keyPoints: [
      "Never mock away the logic you are actually trying to verify.",
      "Automate typecheck + lint + tests in CI before merge.",
    ],
    followUps: ["How do you make flaky UI tests deterministic?"],
    tags: ["Testing", "CI/CD"],
    sortOrder: 7,
  },
  {
    domainSlug: "system-design",
    domainName: "System Design",
    difficulty: "hard",
    question: "Design a Rate Limiter for a multi-server API platform without race conditions.",
    answerSummary: "Store sliding-window or token-bucket counters centrally in Redis (using atomic Lua scripts or INCR + EXPIRE) so horizontally scaled API servers share a single consistent quota view.",
    keyPoints: [
      "Token Bucket supports short bursts smoothly while capping steady rate.",
      "Return HTTP 429 + `Retry-After` header clearly.",
    ],
    followUps: ["What should happen if the rate-limit Redis node is temporarily unreachable?"],
    tags: ["Scalability", "Distributed Systems"],
    sortOrder: 8,
  },
  {
    domainSlug: "aiml",
    domainName: "AI & Machine Learning",
    difficulty: "medium",
    question: "How do RAG (Retrieval-Augmented Generation) and Fine-Tuning differ, and when should you combine them?",
    answerSummary: "RAG retrieves live external documents/context at query time (up-to-date facts, citations, strict user permissions); Fine-Tuning teaches a model specific formatting, tone, or domain reasoning without storing fresh facts reliably.",
    keyPoints: [
      "RAG eliminates stale knowledge and enforces per-user row access.",
      "Combine chunking + vector/keyword hybrid search + ground-truth system prompts.",
    ],
    followUps: ["How do you prevent data leakage during train/validation splits?"],
    tags: ["LLM", "RAG", "ML"],
    sortOrder: 9,
  },
  {
    domainSlug: "frontend",
    domainName: "Frontend Engineering",
    difficulty: "medium",
    question: "In React & Next.js App Router, when should a component stay a Server Component vs `'use client'`?",
    answerSummary: "Keep data fetching, DB queries, and heavy static markup as Server Components (zero client JS bundle shipped); mark only interactive leaf widgets using `useState`, `useEffect`, or browser APIs as `'use client'`.",
    keyPoints: [
      "Respect Web Vitals: LCP, CLS, INP.",
      "Sanitize any dynamic URLs/HTML to prevent XSS.",
    ],
    followUps: ["Explain how optimistic UI updates recover cleanly when an API fails."],
    tags: ["React", "Next.js", "Web"],
    sortOrder: 10,
  },
  {
    domainSlug: "backend",
    domainName: "Backend Engineering",
    difficulty: "medium",
    question: "How do you make webhook handlers and credit/payment deductions idempotent under retries?",
    answerSummary: "Require a unique idempotency key per logical operation and execute balance checks + state updates inside an atomic SQL transaction with `WHERE balance >= cost` constraints.",
    keyPoints: [
      "Enforce ownership checks strictly from the verified server session (`session.user.id`).",
      "Never trust user IDs, prices, or balances passed from the frontend.",
    ],
    followUps: ["What HTTP status codes distinguish client validation errors (400/422) vs transient server errors (502/503)?"],
    tags: ["APIs", "Security", "Postgres"],
    sortOrder: 11,
  },
];

export interface SeedAssessmentQuestion {
  questionType: "mcq" | "true_false" | "short_answer";
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  acceptedAnswers?: string[];
  explanation: string;
  relatedLessonSlug?: string;
}

export interface SeedAssessmentDefinition {
  slug: string;
  title: string;
  kind: "diagnostic" | "topic" | "module" | "course" | "level" | "readiness";
  courseSlug: string;
  passingScore: number;
  timeLimitSeconds: number;
  questions: SeedAssessmentQuestion[];
}

export const ASSESSMENTS_CATALOG: SeedAssessmentDefinition[] = [
  {
    slug: "engineering-foundations-diagnostic",
    title: "Engineering Foundations Diagnostic",
    kind: "diagnostic",
    courseSlug: "http-and-backend-foundations",
    passingScore: 60,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "Which HTTP method is idempotent by specification when updating a full resource?",
        options: [
          { key: "a", label: "POST" },
          { key: "b", label: "PUT" },
          { key: "c", label: "CONNECT" },
          { key: "d", label: "PATCH (always)" },
        ],
        correctOptionKey: "b",
        explanation: "Repeating the same PUT request replaces the target resource with the same state.",
        relatedLessonSlug: "how-http-requests-work",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Hiding an admin button in React is sufficient to protect an internal API endpoint.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "false",
        explanation: "Authorization must always be enforced on the server because callers can invoke APIs directly.",
      },
      {
        questionType: "mcq",
        prompt: "What is the average time complexity of a hash map lookup by key?",
        options: [
          { key: "a", label: "O(1)" },
          { key: "b", label: "O(log n)" },
          { key: "c", label: "O(n)" },
          { key: "d", label: "O(n^2)" },
        ],
        correctOptionKey: "a",
        explanation: "Hash functions map keys to buckets in constant expected time.",
      },
      {
        questionType: "short_answer",
        prompt: "What SQL clause enables atomic insert-or-update (idempotent upserts) in PostgreSQL?",
        options: [],
        correctOptionKey: "ON CONFLICT",
        acceptedAnswers: ["on conflict", "insert on conflict", "on conflict do update"],
        explanation: "PostgreSQL uses ON CONFLICT DO UPDATE (or DO NOTHING) to handle duplicate keys atomically.",
      },
    ],
  },
  {
    slug: "python-and-dsa-readiness",
    title: "Python & Algorithms Check",
    kind: "course",
    courseSlug: "python-programming",
    passingScore: 70,
    timeLimitSeconds: 600,
    questions: [
      {
        questionType: "mcq",
        prompt: "Why should default arguments in Python functions avoid mutable objects like `[]`?",
        options: [
          { key: "a", label: "Default objects are evaluated once at `def` time and shared across calls" },
          { key: "b", label: "Python bans lists in functions" },
          { key: "c", label: "Lists require SQL imports" },
          { key: "d", label: "Lambda disables lists" },
        ],
        correctOptionKey: "a",
        explanation: "Use `None` as default and instantiate inside the function body.",
        relatedLessonSlug: "python-function-declaration",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Membership checks (`x in my_set`) on a Python `set` average O(1) time complexity.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "true",
        explanation: "Python sets use hash tables under the hood.",
      },
      {
        questionType: "mcq",
        prompt: "Which Git command reviews exact staged changes right before committing?",
        options: [
          { key: "a", label: "git diff --cached" },
          { key: "b", label: "git clone" },
          { key: "c", label: "git branch -d" },
          { key: "d", label: "git reset --hard" },
        ],
        correctOptionKey: "a",
        explanation: "`--cached` (or `--staged`) diffs staging area against HEAD.",
        relatedLessonSlug: "git-atomic-commits-branching",
      },
    ],
  },
  {
    slug: "ai-ml-evaluation-assessment",
    title: "AI & Applied ML Verification Assessment",
    kind: "readiness",
    courseSlug: "machine-learning-foundations",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "When must a feature scaler (`StandardScaler`) be fit in a machine learning pipeline?",
        options: [
          { key: "a", label: "Strictly on the training split inside cross-validation" },
          { key: "b", label: "Across train + test combined before splitting" },
          { key: "c", label: "Only on test labels" },
          { key: "d", label: "After deploying to users" },
        ],
        correctOptionKey: "a",
        explanation: "Fitting on test data leaks holdout distribution statistics.",
        relatedLessonSlug: "ml-leak-free-pipelines",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Unvalidated JSON returned from an LLM should be parsed directly with `eval()` in Node.js.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "false",
        explanation: "Always treat model outputs as untrusted data and parse with JSON.parse + Zod schemas.",
        relatedLessonSlug: "ollama-structured-outputs",
      },
      {
        questionType: "short_answer",
        prompt: "Which metric gives better signal than raw accuracy on a 99:1 imbalanced anomaly dataset (e.g. PR-AUC or F1)?",
        options: [],
        correctOptionKey: "PR-AUC",
        acceptedAnswers: ["pr-auc", "f1", "recall", "precision-recall"],
        explanation: "Precision-Recall AUC and F1 focus on rare positive class performance.",
      },
    ],
  },
  {
    slug: "sql-data-dbre-assessment",
    title: "PostgreSQL, Pipelines & DBRE Assessment",
    kind: "course",
    courseSlug: "database-internals-and-dbre",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "What PostgreSQL mechanism allows concurrent SELECT queries to read consistent snapshots without read locks?",
        options: [
          { key: "a", label: "MVCC (Multi-Version Concurrency Control)" },
          { key: "b", label: "CSS Flexbox" },
          { key: "c", label: "DNS round-robin" },
          { key: "d", label: "Global mutex lock per query" },
        ],
        correctOptionKey: "a",
        explanation: "MVCC retains versioned tuples for active snapshot visibility.",
        relatedLessonSlug: "postgres-mvcc-and-wal",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Database backups are considered verified only after performing an actual test restore.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "true",
        explanation: "Only verified restore drills prove backups are usable.",
      },
      {
        questionType: "mcq",
        prompt: "Which ingestion design ensures retrying a failed ETL job does not insert duplicate rows?",
        options: [
          { key: "a", label: "Upsert (`ON CONFLICT`) keyed by a deterministic natural key" },
          { key: "b", label: "Appending blindly without primary keys" },
          { key: "c", label: "Sleeping 10 seconds" },
          { key: "d", label: "Removing constraints" },
        ],
        correctOptionKey: "a",
        explanation: "Idempotent upserts guarantee repeatable table state across retries.",
        relatedLessonSlug: "idempotent-etl-upserts",
      },
    ],
  },
  {
    slug: "security-cloud-network-assessment",
    title: "Security, Cloud Containers & Networking Assessment",
    kind: "readiness",
    courseSlug: "cybersecurity-and-network-defense",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "In STRIDE threat modeling, preventing an authenticated user from reading another student's project mitigates which flaw?",
        options: [
          { key: "a", label: "Information Disclosure / Elevation of Privilege (IDOR)" },
          { key: "b", label: "Font weight mismatch" },
          { key: "c", label: "Slow CSS animation" },
          { key: "d", label: "Missing favicon" },
        ],
        correctOptionKey: "a",
        explanation: "Enforcing object ownership blocks Broken Object Level Authorization (IDOR).",
        relatedLessonSlug: "stride-threat-modeling-basics",
      },
      {
        questionType: "mcq",
        prompt: "Which handshake sequence establishes a reliable TCP connection?",
        options: [
          { key: "a", label: "SYN -> SYN-ACK -> ACK" },
          { key: "b", label: "FIN -> SYN -> GET" },
          { key: "c", label: "TLS -> UDP -> ICMP" },
          { key: "d", label: "PUT -> POST -> DELETE" },
        ],
        correctOptionKey: "a",
        explanation: "Three-way TCP handshake synchronizes sequence numbers.",
        relatedLessonSlug: "tcp-handshake-and-tls",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Production secrets should be baked into Docker images via `COPY .env` so containers boot quickly.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "false",
        explanation: "Inject environment secrets strictly at runtime via secret managers.",
        relatedLessonSlug: "immutable-containers-env-separation",
      },
    ],
  },
  {
    slug: "hardware-robotics-iot-vlsi-assessment",
    title: "Embedded, IoT, Robotics & VLSI Engineering Assessment",
    kind: "readiness",
    courseSlug: "vlsi-rtl-and-hardware-design",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "Inside SystemVerilog sequential `always_ff` blocks, which assignment operator models edge-triggered flip-flops safely?",
        options: [
          { key: "a", label: "Non-blocking (`<=`)" },
          { key: "b", label: "Blocking (`=`)" },
          { key: "c", label: "SQL JOIN" },
          { key: "d", label: "HTTP PATCH" },
        ],
        correctOptionKey: "a",
        explanation: "Non-blocking assignments prevent race conditions across flip-flop stages.",
        relatedLessonSlug: "vlsi-rtl-assignments",
      },
      {
        questionType: "mcq",
        prompt: "Why do hard real-time embedded ISRs avoid calling `malloc()`?",
        options: [
          { key: "a", label: "Dynamic allocation has unbounded latency and fragmentation risk" },
          { key: "b", label: "Static buffers cannot exist in C" },
          { key: "c", label: "ISRs run in CSS" },
          { key: "d", label: "MQTT blocks malloc" },
        ],
        correctOptionKey: "a",
        explanation: "Pre-allocated static ring buffers keep ISR timing deterministic.",
        relatedLessonSlug: "embedded-static-buffers-isr",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Conditional integration clamping (anti-windup) prevents robot actuators from overshooting after saturation.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "true",
        explanation: "Anti-windup stops unbounded integral buildup when actuators clamp.",
        relatedLessonSlug: "robotics-pid-control",
      },
    ],
  },
  {
    slug: "systems-graphics-web3-quantum-assessment",
    title: "Systems, 3D Graphics, Web3 & Quantum Readiness",
    kind: "readiness",
    courseSlug: "systems-programming-os-compilers",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "How does consistent global lock ordering eliminate multi-mutex deadlocks?",
        options: [
          { key: "a", label: "It removes circular wait cycles" },
          { key: "b", label: "It disables virtual memory" },
          { key: "c", label: "It doubles frame rate" },
          { key: "d", label: "It removes gas fees" },
        ],
        correctOptionKey: "a",
        explanation: "All threads acquire locks in non-decreasing global ID order.",
        relatedLessonSlug: "os-virtual-memory-concurrency",
      },
      {
        questionType: "mcq",
        prompt: "In Solidity contracts, what order enforces the Checks-Effects-Interactions pattern?",
        options: [
          { key: "a", label: "Validate -> Mutate balances -> External call" },
          { key: "b", label: "External call -> Mutate balances -> Validate" },
          { key: "c", label: "Mutate balances -> External call -> Skip validation" },
          { key: "d", label: "Deploy without tests" },
        ],
        correctOptionKey: "a",
        explanation: "CEI prevents reentrancy drains before balances update.",
        relatedLessonSlug: "web3-reentrancy-cei",
      },
      {
        questionType: "mcq",
        prompt: "Which quantum gate maps `|0⟩` into equal superposition?",
        options: [
          { key: "a", label: "Hadamard (`H`)" },
          { key: "b", label: "SWAP" },
          { key: "c", label: "GLSL Vertex" },
          { key: "d", label: "Mutex" },
        ],
        correctOptionKey: "a",
        explanation: "Applying `H` produces `(|0⟩ + |1⟩)/√2`.",
        relatedLessonSlug: "quantum-bell-state-circuits",
      },
    ],
  },
  {
    slug: "qa-uiux-product-readiness",
    title: "QA Automation, Accessibility & Product Architecture",
    kind: "readiness",
    courseSlug: "uiux-design-systems-and-a11y",
    passingScore: 70,
    timeLimitSeconds: 900,
    questions: [
      {
        questionType: "mcq",
        prompt: "What is the minimum WCAG AA contrast ratio required for normal body text?",
        options: [
          { key: "a", label: "4.5:1" },
          { key: "b", label: "1.5:1" },
          { key: "c", label: "2.2:1" },
          { key: "d", label: "25:1" },
        ],
        correctOptionKey: "a",
        explanation: "WCAG AA enforces 4.5:1 for normal text and 3:1 for large text.",
        relatedLessonSlug: "uiux-tokens-and-wcag",
      },
      {
        questionType: "true_false",
        prompt: "True or False: Exhausting an SLO error budget signals teams to pause risky launches and invest in reliability.",
        options: [
          { key: "true", label: "True" },
          { key: "false", label: "False" },
        ],
        correctOptionKey: "true",
        explanation: "Error budgets balance shipping velocity against reliability.",
        relatedLessonSlug: "product-adrs-and-slos",
      },
      {
        questionType: "mcq",
        prompt: "What makes unit tests deterministic across timezones and days?",
        options: [
          { key: "a", label: "Injecting fixed UTC clock timestamps into pure date helpers" },
          { key: "b", label: "Calling live external APIs in tests" },
          { key: "c", label: "Using random delays" },
          { key: "d", label: "Skipping edge assertions" },
        ],
        correctOptionKey: "a",
        explanation: "Clock injection removes wall-clock flakiness.",
        relatedLessonSlug: "deterministic-unit-testing",
      },
    ],
  },
];

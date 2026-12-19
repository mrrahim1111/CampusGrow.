export interface SeedProjectTemplate {
  slug: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "professional";
  roleSlug: string;
  courseSlug: string;
  problemStatement: string;
  description: string;
  outcomes: string[];
  technologies: string[];
  milestones: string[];
  evaluationCriteria: string[];
}

export const PROJECT_TEMPLATES: SeedProjectTemplate[] = [
  {
    slug: "fs-beginner-personal-portfolio",
    title: "Accessible Personal Engineering Portfolio",
    difficulty: "beginner",
    roleSlug: "full-stack-developer",
    courseSlug: "modern-react-nextjs",
    problemStatement:
      "Build a responsive, accessible personal portfolio with light/dark theme tokens and zero layout overflow.",
    description:
      "Practice semantic HTML, centralized CSS tokens, keyboard navigation, and clean project showcase cards.",
    outcomes: [
      "Implement light and dark theme variables cleanly.",
      "Ensure WCAG AA contrast and keyboard-focus visibility.",
    ],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS"],
    milestones: [
      "Define semantic colour tokens in CSS.",
      "Build responsive project cards and accessible navigation.",
      "Verify keyboard navigation and mobile layout.",
    ],
    evaluationCriteria: [
      "Zero hardcoded theme colours that break dark mode.",
      "Responsive layout on 375px mobile and 1280px desktop.",
    ],
  },
  {
    slug: "fs-intermediate-auth-notes",
    title: "Multi-User Authenticated Notes API & UI",
    difficulty: "intermediate",
    roleSlug: "full-stack-developer",
    courseSlug: "http-and-backend-foundations",
    problemStatement:
      "Create a secure notes workspace where users can sign in, create/edit/delete notes, and never access another user's records.",
    description:
      "Apply server-side session checks, Zod validation, and ownership-scoped PostgreSQL queries.",
    outcomes: [
      "Prevent IDOR across all CRUD endpoints.",
      "Return standardized error envelopes with request IDs.",
    ],
    technologies: ["Next.js", "PostgreSQL", "Drizzle ORM", "Zod"],
    milestones: [
      "Design notes table with user_id foreign key and index.",
      "Implement GET/POST/PATCH/DELETE API routes with requireSession().",
      "Write automated authorization tests for allowed and denied access.",
    ],
    evaluationCriteria: [
      "Unauthenticated calls return 401.",
      "Cross-user access attempts return 404/403.",
    ],
  },
  {
    slug: "fs-advanced-realtime-workspace",
    title: "Full-Stack Collaborative Issue Tracker",
    difficulty: "advanced",
    roleSlug: "full-stack-developer",
    courseSlug: "relational-databases-postgresql",
    problemStatement:
      "Design an atomic multi-user project tracker with status transitions, activity logs, and indexed filtering.",
    description:
      "Use PostgreSQL transactions, composite indexes, and clean Server/Client Component boundaries.",
    outcomes: [
      "Wrap status updates + audit logs in atomic DB transactions.",
      "Verify query plans with EXPLAIN ANALYZE.",
    ],
    technologies: ["Next.js", "PostgreSQL", "Drizzle ORM", "Vitest"],
    milestones: [
      "Model projects, issues, and audit_events tables.",
      "Implement atomic status transition service.",
      "Verify pagination and error states.",
    ],
    evaluationCriteria: [
      "Zero partial writes on simulated mid-transaction errors.",
      "Clean pagination and loading/empty/error states.",
    ],
  },
  {
    slug: "ai-intermediate-structured-extractor",
    title: "Schema-Validated AI Study Summarizer",
    difficulty: "intermediate",
    roleSlug: "ai-engineer",
    courseSlug: "applied-ai-and-llm-systems",
    problemStatement:
      "Build a server-side AI summarizer using a local Ollama model or Gemini adapter that guarantees valid JSON output.",
    description:
      "Practice prompt boundaries, Zod validation of LLM output, per-user rate limits, and graceful 503 fallbacks.",
    outcomes: [
      "Isolate LLM calls behind a server adapter.",
      "Handle malformed outputs and offline models honestly.",
    ],
    technologies: ["TypeScript", "Ollama", "Zod", "Next.js API"],
    milestones: [
      "Define strict Zod output schema for summaries and flashcards.",
      "Implement rate limiting and daily quota tracking.",
      "Test offline provider fallback behavior.",
    ],
    evaluationCriteria: [
      "Zero API keys or internal URLs exposed to browser.",
      "Invalid LLM JSON is rejected cleanly without crashing.",
    ],
  },
  {
    slug: "ai-professional-capstone-tutor",
    title: "Evaluated Domain AI Copilot Capstone",
    difficulty: "professional",
    roleSlug: "ai-engineer",
    courseSlug: "capstone-and-career-readiness",
    problemStatement:
      "Deliver an end-to-end AI engineering assistant with an automated evaluation suite measuring accuracy and refusal behavior.",
    description:
      "Combine Python/TypeScript tooling, reproducible evaluation fixtures, quota protection, and documentation.",
    outcomes: [
      "Measure model quality against deterministic test cases.",
      "Document failure modes and privacy boundaries.",
    ],
    technologies: ["Python", "Ollama", "PostgreSQL", "Vitest"],
    milestones: [
      "Build golden evaluation dataset (20+ test prompts).",
      "Run automated schema & accuracy checks.",
      "Publish architecture decision record.",
    ],
    evaluationCriteria: [
      "Reproducible evaluation score report.",
      "PII-free prompt pipeline.",
    ],
  },
  {
    slug: "de-intermediate-idempotent-etl",
    title: "Idempotent CSV-to-PostgreSQL Ingestion Pipeline",
    difficulty: "intermediate",
    roleSlug: "data-engineer",
    courseSlug: "data-pipelines-and-warehousing",
    problemStatement:
      "Build a repeatable Python + SQL ingestion job that cleans raw CSV files and loads them into PostgreSQL without duplicating rows on retry.",
    description:
      "Implement schema checks, deduplication keys, quarantine logs for bad rows, and atomic batch commits.",
    outcomes: [
      "Ensure re-running the pipeline produces identical table state.",
      "Log rejected rows clearly without silent data loss.",
    ],
    technologies: ["Python", "PostgreSQL", "SQL"],
    milestones: [
      "Define staging and clean target tables with unique natural keys.",
      "Implement validation + quarantine handling.",
      "Test retry idempotency across 3 consecutive runs.",
    ],
    evaluationCriteria: [
      "Zero duplicate rows after repeated runs.",
      "Explicit rejection count and error report.",
    ],
  },
  {
    slug: "sec-intermediate-threat-model-audit",
    title: "STRIDE Threat Model & IDOR Security Audit",
    difficulty: "intermediate",
    roleSlug: "cybersecurity-analyst",
    courseSlug: "cybersecurity-and-network-defense",
    problemStatement:
      "Perform a structured STRIDE threat model and write negative authorization tests proving cross-user access is blocked.",
    description:
      "Map trust boundaries, identify IDOR and session-handling risks, and verify server-side ownership enforcement.",
    outcomes: [
      "Document trust boundaries and threat mitigations clearly.",
      "Prove 401/403/404 enforcement via automated tests.",
    ],
    technologies: ["OWASP ASVS", "TypeScript", "Vitest"],
    milestones: [
      "Diagram client, API, DB, and sandbox trust boundaries.",
      "Write STRIDE findings table with concrete mitigations.",
      "Add negative tests for unauthorized and cross-user requests.",
    ],
    evaluationCriteria: [
      "All 6 STRIDE categories evaluated.",
      "Automated tests pass for denied access paths.",
    ],
  },
  {
    slug: "cloud-intermediate-container-pipeline",
    title: "Hardened Multi-Stage Container & CI Quality Gate",
    difficulty: "intermediate",
    roleSlug: "devops-engineer",
    courseSlug: "cloud-containers-and-devops",
    problemStatement:
      "Containerize a Next.js + PostgreSQL service using non-root execution, .dockerignore, and automated CI checks.",
    description:
      "Separate build artifacts from runtime secrets and enforce typecheck, lint, test, and health checks in CI.",
    outcomes: [
      "Zero secrets baked into container image layers.",
      "Automated quality gates block failing builds.",
    ],
    technologies: ["Docker", "PostgreSQL", "GitHub Actions"],
    milestones: [
      "Create .dockerignore and multi-stage non-root Dockerfile.",
      "Wire /api/health readiness check.",
      "Configure CI workflow running typecheck, lint, and tests.",
    ],
    evaluationCriteria: [
      "Image runs as non-root user.",
      "Environment variables injected solely at runtime.",
    ],
  },
  {
    slug: "qa-beginner-authorization-test-suite",
    title: "Deterministic Business Rule & Auth Test Suite",
    difficulty: "beginner",
    roleSlug: "quality-assurance-engineer",
    courseSlug: "software-testing-and-qa",
    problemStatement:
      "Build a deterministic Vitest suite testing boundary conditions, rate limits, and validation schemas.",
    description:
      "Eliminate flaky date/network dependencies by injecting clocks and asserting both valid and invalid inputs.",
    outcomes: [
      "100% deterministic pass rate across repeated runs.",
      "Full boundary coverage for edge inputs.",
    ],
    technologies: ["Vitest", "TypeScript", "Zod"],
    milestones: [
      "Identify edge boundaries (min/max values, leap days, rate-limit thresholds).",
      "Write isolated unit tests with fixed fixtures.",
    ],
    evaluationCriteria: [
      "Zero reliance on live wall-clock or external network.",
      "All negative error paths asserted.",
    ],
  },
  {
    slug: "be-advanced-rate-limited-api",
    title: "Idempotent Ledger & Rate-Limited Backend Service",
    difficulty: "advanced",
    roleSlug: "backend-developer",
    courseSlug: "relational-databases-postgresql",
    problemStatement:
      "Implement a double-entry balance transfer service protected by idempotency keys, row locks, and per-user rate limits.",
    description:
      "Eliminate race conditions under concurrent requests using PostgreSQL transactions and unique idempotency keys.",
    outcomes: [
      "Handle duplicate client retries idempotently without double-charging.",
      "Verify concurrency invariants with automated parallel tests.",
    ],
    technologies: ["TypeScript", "PostgreSQL", "Drizzle ORM", "Vitest"],
    milestones: [
      "Design accounts, ledger_entries, and idempotency_keys schema.",
      "Wrap debit/credit in a serializable or row-locked transaction.",
      "Add concurrent duplicate-retry tests.",
    ],
    evaluationCriteria: [
      "Parallel duplicate POSTs yield exactly one ledger transfer.",
      "Zero negative balances permitted.",
    ],
  },
  {
    slug: "mob-intermediate-offline-sync",
    title: "Offline-First Study Companion Mobile Sync Engine",
    difficulty: "intermediate",
    roleSlug: "mobile-application-developer",
    courseSlug: "mobile-app-engineering",
    problemStatement:
      "Build a mobile note/flashcard sync queue storing tokens securely and replaying mutations when connectivity returns.",
    description:
      "Practice secure credential storage, optimistic UI states, and exponential backoff retries.",
    outcomes: [
      "Store session tokens outside unencrypted storage.",
      "Queue offline edits cleanly without duplicate submissions.",
    ],
    technologies: ["TypeScript", "REST APIs", "Keychain/Keystore Patterns"],
    milestones: [
      "Implement deterministic mutation queue with client UUIDs.",
      "Test offline -> online replay idempotency.",
    ],
    evaluationCriteria: [
      "Replaying queued items produces exact server convergence.",
      "Tokens never written to plaintext logs.",
    ],
  },
  {
    slug: "ml-intermediate-churn-pipeline",
    title: "Leak-Free Classification & Calibration Pipeline",
    difficulty: "intermediate",
    roleSlug: "machine-learning-engineer",
    courseSlug: "machine-learning-foundations",
    problemStatement:
      "Train and evaluate a tabular risk classifier using scikit-learn Pipelines, time-aware splits, and PR-AUC error analysis.",
    description:
      "Prevent data leakage by encapsulating all preprocessing inside cross-validation pipelines.",
    outcomes: [
      "Compare baseline vs tuned gradient boosting honestly.",
      "Output calibration curves and confusion matrix diagnostics.",
    ],
    technologies: ["Python", "scikit-learn", "NumPy", "pytest"],
    milestones: [
      "Implement chronological split + Pipeline preprocessing.",
      "Add unit test asserting no holdout leakage.",
    ],
    evaluationCriteria: [
      "Scaler fit exclusively on train folds.",
      "Holdout metrics reproducible with fixed random seeds.",
    ],
  },
  {
    slug: "net-intermediate-dns-tls-inspector",
    title: "Automated DNS, Port & TLS Handshake Diagnostic CLI",
    difficulty: "intermediate",
    roleSlug: "network-engineer",
    courseSlug: "computer-networking-and-protocols",
    problemStatement:
      "Build a CLI diagnostic tool that separates DNS failures, TCP timeouts, RST refusals, and TLS expiry warnings clearly.",
    description:
      "Practice socket state inspection, certificate chain verification, and structured diagnostic JSON output.",
    outcomes: [
      "Distinguish DNS vs TCP vs TLS failure layers rapidly.",
      "Surface exact certificate issuer and expiration window.",
    ],
    technologies: ["Python", "TCP/IP", "DNS", "TLS 1.3"],
    milestones: [
      "Implement non-blocking socket connect with bounded timeouts.",
      "Inspect peer X.509 metadata and report structured status.",
    ],
    evaluationCriteria: [
      "All network calls enforce explicit connect/read timeouts.",
      "Outputs actionable remediation per layer.",
    ],
  },
  {
    slug: "dbre-advanced-pitr-recovery-lab",
    title: "PostgreSQL Query Plan Tuning & PITR Recovery Drill",
    difficulty: "advanced",
    roleSlug: "database-administrator",
    courseSlug: "database-internals-and-dbre",
    problemStatement:
      "Diagnose a sequential-scan bottleneck using `EXPLAIN (ANALYZE, BUFFERS)`, add a composite index safely, and verify a backup restore.",
    description:
      "Apply MVCC visibility knowledge, lock timeouts, and verified backup/restore procedures.",
    outcomes: [
      "Cut query buffer reads by >80% using composite B-tree index.",
      "Verify `pg_dump` / `pg_restore` into a disposable database.",
    ],
    technologies: ["PostgreSQL 16", "SQL", "pg_dump"],
    milestones: [
      "Capture before/after EXPLAIN (ANALYZE, BUFFERS) plans.",
      "Execute and document verified restore test.",
    ],
    evaluationCriteria: [
      "Migration enforces lock_timeout safety.",
      "Restore row counts match baseline snapshot.",
    ],
  },
  {
    slug: "sys-advanced-lock-free-allocator-pool",
    title: "Deadlock-Free Concurrent Worker & Static Arena Pool",
    difficulty: "advanced",
    roleSlug: "systems-programmer",
    courseSlug: "systems-programming-os-compilers",
    problemStatement:
      "Implement a deterministic fixed-size memory pool and ordered multi-resource worker queue verified with AddressSanitizer.",
    description:
      "Apply OS memory boundaries, lock ordering, and leak-free resource cleanup.",
    outcomes: [
      "Zero data races or leaks under ASan/TSan.",
      "Bounded memory footprint under burst traffic.",
    ],
    technologies: ["C17", "POSIX Threads", "ASan"],
    milestones: [
      "Implement fixed-block arena allocator.",
      "Eliminate lock inversions with resource ID ordering.",
    ],
    evaluationCriteria: [
      "Passes `-fsanitize=address,undefined` cleanly.",
      "Zero heap fragmentation across 100k cycles.",
    ],
  },
  {
    slug: "emb-intermediate-isr-ring-buffer",
    title: "Lock-Free Interrupt Ring Buffer Telemetry Firmware",
    difficulty: "intermediate",
    roleSlug: "embedded-systems-engineer",
    courseSlug: "embedded-c-and-rtos",
    problemStatement:
      "Build a single-producer/single-consumer static circular buffer moving UART sensor bytes from an ISR to an RTOS task.",
    description:
      "Eliminate dynamic allocation inside interrupts and test overflow handling deterministically.",
    outcomes: [
      "Zero `malloc` calls during runtime execution.",
      "Deterministic overrun counters when consumer stalls.",
    ],
    technologies: ["C17", "FreeRTOS", "Static Memory"],
    milestones: [
      "Implement power-of-two ring buffer with atomic indices.",
      "Write host-side unit tests covering full/empty wrap-around.",
    ],
    evaluationCriteria: [
      "Passes wrap-around edge tests deterministically.",
      "Bounds strictly verified without undefined behavior.",
    ],
  },
  {
    slug: "iot-intermediate-mqtt-edge-gateway",
    title: "Offline-Resilient MQTT Edge Telemetry Gateway",
    difficulty: "intermediate",
    roleSlug: "iot-engineer",
    courseSlug: "iot-edge-and-telemetry",
    problemStatement:
      "Buffer sensor telemetry during link outages and flush under MQTT QoS 1 with backend `(device_id, seq)` deduplication.",
    description:
      "Connect constrained edge buffering patterns to idempotent cloud ingestion.",
    outcomes: [
      "Survive simulated disconnects with zero lost or duplicated records.",
      "Enforce signed payload integrity and TLS.",
    ],
    technologies: ["Python", "MQTT", "PostgreSQL", "TLS"],
    milestones: [
      "Implement bounded persistent ring buffer.",
      "Verify deduplication across simulated reconnect storms.",
    ],
    evaluationCriteria: [
      "Duplicate QoS 1 deliveries yield single clean row.",
      "Ring buffer stays under fixed storage cap.",
    ],
  },
  {
    slug: "rob-advanced-pid-ros2-controller",
    title: "Clamped PID Velocity Controller & ROS2 Safety Watchdog",
    difficulty: "advanced",
    roleSlug: "robotics-software-engineer",
    courseSlug: "robotics-kinematics-and-ros2",
    problemStatement:
      "Build a fixed-dt PID wheel velocity controller with anti-windup and an automatic zero-velocity watchdog if command heartbeats drop.",
    description:
      "Combine feedback control loops with fail-safe physical robotics invariants.",
    outcomes: [
      "Zero integral windup under motor saturation.",
      "Watchdog halts motors cleanly within 100ms of heartbeat loss.",
    ],
    technologies: ["Python", "C++", "ROS2"],
    milestones: [
      "Implement PID step with anti-windup and output clamping.",
      "Test step response and heartbeat timeout safety.",
    ],
    evaluationCriteria: [
      "Step response settles smoothly without unbounded oscillation.",
      "Timeout safety halts output immediately.",
    ],
  },
  {
    slug: "vlsi-advanced-verilog-uart-fsm",
    title: "Synchronous UART Transmitter FSM & SystemVerilog Testbench",
    difficulty: "advanced",
    roleSlug: "vlsi-design-engineer",
    courseSlug: "vlsi-rtl-and-hardware-design",
    problemStatement:
      "Design a synthesizable SystemVerilog UART transmitter FSM using `always_ff` / `always_comb` and a self-checking testbench.",
    description:
      "Eliminate latch inference, handle reset cleanly, and verify bit timing across baud frames.",
    outcomes: [
      "Zero latch warnings or mixed blocking/non-blocking bugs.",
      "Self-checking assertions verify start/data/stop framing.",
    ],
    technologies: ["SystemVerilog", "Verilog", "Simulation"],
    milestones: [
      "Model IDLE -> START -> DATA -> STOP state machine cleanly.",
      "Add SystemVerilog assertions verifying baud frame integrity.",
    ],
    evaluationCriteria: [
      "Clean reset and deterministic state transitions.",
      "Testbench fails loudly on bit corruption.",
    ],
  },
  {
    slug: "game-intermediate-fixed-physics-shader",
    title: "Fixed-Timestep 2D/3D Physics Engine & GLSL Shader Demo",
    difficulty: "intermediate",
    roleSlug: "game-developer",
    courseSlug: "graphics-shaders-and-game-engines",
    problemStatement:
      "Create an accumulator-based fixed physics loop paired with an interpolated WebGL/GLSL shader pass.",
    description:
      "Keep collision simulation identical at 30Hz, 60Hz, and 144Hz display refresh rates.",
    outcomes: [
      "Deterministic trajectories across variable frame deltas.",
      "Frame-spike clamping prevents tunneling.",
    ],
    technologies: ["TypeScript", "WebGL", "GLSL"],
    milestones: [
      "Implement `tickEngine` fixed accumulator loop.",
      "Render transformed geometry using MVP matrices.",
    ],
    evaluationCriteria: [
      "Identical physics end-state across uneven frame intervals.",
      "Shaders compile cleanly without runtime warnings.",
    ],
  },
  {
    slug: "web3-advanced-merkle-vault",
    title: "CEI-Safe Token Vault & Merkle Allowlist Verifier",
    difficulty: "advanced",
    roleSlug: "blockchain-developer",
    courseSlug: "blockchain-cryptography-and-web3",
    problemStatement:
      "Implement a smart contract vault applying Checks-Effects-Interactions, `nonReentrant`, and Merkle proof verification.",
    description:
      "Defend on-chain funds against reentrancy drains and invalid signatures.",
    outcomes: [
      "Pass adversarial reentrancy test cases.",
      "Verify Merkle inclusion proofs cleanly.",
    ],
    technologies: ["Solidity", "Foundry", "EVM"],
    milestones: [
      "Implement Merkle root proof validation.",
      "Write failing-attack test confirming reentrancy reverts.",
    ],
    evaluationCriteria: [
      "Strict CEI state ordering on all withdrawals.",
      "Zero reliance on `tx.origin`.",
    ],
  },
  {
    slug: "qcomp-advanced-bell-grover-sim",
    title: "Qiskit Bell State & 2-Qubit Grover Circuit Verifier",
    difficulty: "advanced",
    roleSlug: "quantum-computing-engineer",
    courseSlug: "quantum-computing-fundamentals",
    problemStatement:
      "Construct and verify entangled Bell states and a 2-qubit Grover search circuit using statevector & shot histograms.",
    description:
      "Measure amplitude amplification probabilities deterministically against simulator fixtures.",
    outcomes: [
      "Confirm 50/50 `00`/`11` Bell correlation.",
      "Achieve near-100% target state probability on 2-qubit Grover step.",
    ],
    technologies: ["Python", "Qiskit", "Linear Algebra"],
    milestones: [
      "Build Bell state circuit and assert correlation ratios.",
      "Implement 2-qubit oracle + diffuser.",
    ],
    evaluationCriteria: [
      "Verified statevector amplitudes sum to 1.0.",
      "Clean, compact CNOT depth.",
    ],
  },
  {
    slug: "uiux-beginner-accessible-token-kit",
    title: "WCAG AA Dual-Theme Token System & Component Kit",
    difficulty: "beginner",
    roleSlug: "uiux-engineer",
    courseSlug: "uiux-design-systems-and-a11y",
    problemStatement:
      "Create a reusable button, input, and card component kit consuming semantic light/dark CSS tokens with WCAG AA contrast.",
    description:
      "Pair visual design tokens with keyboard navigation, visible focus rings, and `prefers-reduced-motion`.",
    outcomes: [
      "Pass 4.5:1 contrast across both light and dark modes.",
      "100% keyboard operable controls with visible focus rings.",
    ],
    technologies: ["CSS Variables", "React", "TypeScript", "WCAG 2.2"],
    milestones: [
      "Define semantic token file.",
      "Verify contrast and reduced-motion rules.",
    ],
    evaluationCriteria: [
      "Zero raw color overrides breaking dark theme.",
      "Accessible labels on every icon control.",
    ],
  },
  {
    slug: "tpm-intermediate-adr-slo-pack",
    title: "Architecture Decision Record (ADR) & SLO Readiness Pack",
    difficulty: "intermediate",
    roleSlug: "technical-product-manager",
    courseSlug: "product-engineering-and-architecture",
    problemStatement:
      "Author a complete ADR + SLO error-budget specification and release readiness checklist for an AI student platform.",
    description:
      "Connect engineering constraints, telemetry indicators, and honest rollout gates cleanly.",
    outcomes: [
      "Document clear system boundaries and failure modes.",
      "Define measurable SLI/SLO targets with error budget policy.",
    ],
    technologies: ["ADRs", "SLOs", "System Design"],
    milestones: [
      "Write ADR comparing two architecture alternatives.",
      "Specify SLI queries and rollout pause criteria.",
    ],
    evaluationCriteria: [
      "Explicit tradeoff matrix and rollback plan.",
      "No unverified metrics or SLA promises.",
    ],
  },
];

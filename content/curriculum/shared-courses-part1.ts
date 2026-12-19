import type { ExtraCourseSeed } from "./extra-courses";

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

export const SHARED_CSE_COURSES_PART_1: ExtraCourseSeed[] = [
  {
    trackSlug: "cs-foundations",
    trackTitle: "Computer Science & Engineering Foundations",
    trackDescription:
      "Focused, single-topic lessons covering HTTP, validation, security, data structures, Python, Git, and relational databases.",
    trackOrder: 1,
    course: {
      slug: "git-and-engineering-workflows",
      title: "Git, Version Control & Engineering Workflows",
      description:
        "Master branching, atomic commits, pull-request reviews, secret hygiene, and reproducible development environments.",
      difficulty: "beginner",
      estimatedMinutes: 80,
      sortOrder: 5,
      objectives: [
        "Isolate feature work cleanly using branches and atomic commits.",
        "Prevent secrets and build artifacts from entering Git history.",
      ],
      skillsCovered: ["git-workflow"],
      technologies: ["Git", "GitHub", "Linux Shell"],
      prerequisites: [],
      subCourses: [
        {
          slug: "git-collaboration-core",
          title: "Version Control & Collaboration",
          description: "Commits, diffs, branching, and review hygiene.",
          sortOrder: 1,
          modules: [
            {
              slug: "branching-and-clean-diffs",
              title: "Branching, Staging & Diff Review",
              sortOrder: 1,
              topics: [
                {
                  slug: "atomic-commits-and-branches",
                  title: "Atomic Commits & Feature Branches",
                  description: "Why small, focused commits make debugging and rollbacks fast.",
                  sortOrder: 1,
                  lesson: {
                    slug: "git-atomic-commits-branching",
                    title: "Git Branching & Atomic Commits",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Pro Git Book — Branching & Merging",
                        url: "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell",
                      },
                    ],
                    content: {
                      whatItIs:
                        "An atomic commit captures one logical change (plus its tests) on a branch so reviewers can understand it and `git revert` can undo it without breaking unrelated code.",
                      whyItExists:
                        "Giant multi-feature commits hide bugs, create painful merge conflicts, and make `git bisect` useless during incident triage.",
                      analogy:
                        "Each commit is a labelled step in an elevator maintenance log rather than changing the cables, buttons, and lighting in one unlabelled entry.",
                      howItIsUsed:
                        "Create a topic branch (`git switch -c feat/auth`), inspect `git diff --staged` before committing, keep `.env.local` and build outputs in `.gitignore`, and verify tests pass before opening a pull request.",
                      productionContext:
                        "Keeping generated lockfiles clean and separating schema migrations from UI tweaks enables zero-downtime rollouts and clean cherry-picks.",
                      learningObjectives: [
                        "Inspect staged changes before committing.",
                        "Use feature branches and rebase/merge safely.",
                        "Keep secrets and environment files out of Git history.",
                      ],
                      commonMistakes: [
                        "Running `git add .` blindly without checking `git status`.",
                        "Committing `.env` credentials or `node_modules`.",
                      ],
                      bestPractices: [
                        "Review every staged line with `git diff --cached`.",
                        "Pair behavioral changes with automated unit tests in the same commit.",
                      ],
                      keyTakeaways: [
                        "Small atomic commits simplify reviews, bisecting, and rollbacks.",
                        "Secrets never belong in Git history, even on private branches.",
                      ],
                      practiceExercises: [
                        "Create a branch, stage only one file interactively with `git add -p`, and inspect `git log --oneline`.",
                      ],
                      relatedTopics: ["Deterministic Unit Testing", "STRIDE Threat Modeling"],
                      estimatedMinutes: 20,
                      codeExamples: [
                        {
                          language: "bash",
                          title: "Safe Feature Branch Workflow",
                          code: `git switch -c feat/role-filter\ngit status\ngit diff --cached\ngit commit -m "Add domain filter validation"`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why should each Git commit represent one logical change?", ["To make code reviews and `git revert` safe", "To increase repository size", "To bypass tests", "To avoid using branches"], 0, "Atomic commits isolate changes for clean review and safe rollback."),
                        q("q2", "What command inspects changes already staged for commit?", ["git diff --cached", "git branch -a", "git rm -rf", "git reset --hard"], 0, "`git diff --cached` shows staged changes."),
                        q("q3", "Where should local `.env.local` credentials be listed?", [".gitignore", "README.md", "package.json", "index.html"], 0, "Listing secret files in `.gitignore` prevents accidental commits."),
                        q("q4", "Which tool helps locate the exact commit that introduced a regression?", ["git bisect", "git clone", "git tag", "git stash"], 0, "`git bisect` binary-searches commit history."),
                        q("q5", "Why is force-pushing shared main branches discouraged?", ["It rewrites shared commit history for teammates", "It deletes local files", "It disables TypeScript", "It encrypts tags"], 0, "Rewriting shared history breaks teammate clones and pull requests."),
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
    trackSlug: "security-and-cloud",
    trackTitle: "Cybersecurity, Cloud & Systems Engineering",
    trackDescription:
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Networking, Databases, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "computer-networking-and-protocols",
      title: "Computer Networking, TCP/IP & DNS Internals",
      description:
        "Master IP subnetting, TCP handshakes, DNS resolution, TLS encryption, and routing diagnostics.",
      difficulty: "intermediate",
      estimatedMinutes: 110,
      sortOrder: 3,
      objectives: [
        "Trace packets across Ethernet, IP, TCP/UDP, DNS, and TLS layers.",
        "Diagnose latency, port binding, and certificate errors systematically.",
      ],
      skillsCovered: ["networking-core", "http-apis"],
      technologies: ["TCP/IP", "DNS", "TLS 1.3", "CIDR"],
      prerequisites: ["git-and-engineering-workflows"],
      subCourses: [
        {
          slug: "transport-and-name-resolution",
          title: "Transport & Resolution Layers",
          description: "TCP reliability, UDP speed, and DNS hierarchies.",
          sortOrder: 1,
          modules: [
            {
              slug: "tcp-udp-dns-module",
              title: "TCP/UDP Handshakes & DNS Resolution",
              sortOrder: 1,
              topics: [
                {
                  slug: "tcp-three-way-handshake-tls",
                  title: "TCP Three-Way Handshake & TLS Termination",
                  description: "How reliable byte streams and encrypted sessions are established.",
                  sortOrder: 1,
                  lesson: {
                    slug: "tcp-handshake-and-tls",
                    title: "TCP Three-Way Handshake & TLS Basics",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "IETF RFC 9293 — Transmission Control Protocol",
                        url: "https://www.rfc-editor.org/rfc/rfc9293",
                      },
                    ],
                    content: {
                      whatItIs:
                        "TCP uses a SYN, SYN-ACK, ACK handshake to synchronize sequence numbers for ordered, loss-recovered delivery before TLS negotiates symmetric session keys.",
                      whyItExists:
                        "IP packets can be dropped, duplicated, or reordered across routers. Applications like HTTPS and Postgres need reliable in-order byte streams protected against eavesdropping.",
                      analogy:
                        "TCP is like confirming both parties hear each other (`SYN` -> `SYN-ACK` -> `ACK`) before reading a numbered, tamper-sealed letter (TLS).",
                      howItIsUsed:
                        "Load balancers terminate TLS 1.3 at the edge, reuse keep-alive TCP connections to upstream Next.js servers, and inspect timeouts/RST packets during outage debugging.",
                      productionContext:
                        "Opening a fresh TCP+TLS connection per database query exhausts sockets and adds tens of milliseconds; connection pools reuse established sockets cleanly.",
                      learningObjectives: [
                        "Explain SYN, SYN-ACK, ACK sequence synchronization.",
                        "Contrast TCP guarantees with connectionless UDP.",
                        "Troubleshoot ECONNREFUSED vs ETIMEDOUT.",
                      ],
                      commonMistakes: [
                        "Confusing `ECONNREFUSED` (port closed immediately) with `ETIMEDOUT` (firewall/routing drop).",
                        "Running production APIs over plain HTTP without TLS termination.",
                      ],
                      bestPractices: [
                        "Enforce HSTS and TLS 1.2+/1.3 in production.",
                        "Set explicit connect and read timeouts on all outbound fetches.",
                      ],
                      keyTakeaways: [
                        "TCP gives reliable ordered streams via sequence numbers and ACKs.",
                        "TLS verifies server identity via X.509 certificates before encrypting payloads.",
                      ],
                      practiceExercises: [
                        "Trace `dig` DNS lookup steps and `curl -v` TLS handshake timings against an HTTPS endpoint.",
                      ],
                      relatedTopics: ["How HTTP Requests & Responses Work", "STRIDE Threat Modeling"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "bash",
                          title: "Inspect DNS & TCP+TLS Timing",
                          code: `dig +short example.com A\ncurl -sS -o /dev/null -w "dns:%{time_namelookup} connect:%{time_connect} tls:%{time_appconnect}\\n" https://example.com`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What is the correct sequence of the TCP three-way handshake?", ["SYN -> SYN-ACK -> ACK", "ACK -> FIN -> SYN", "GET -> POST -> OK", "HELLO -> KEY -> BYE"], 0, "Client sends SYN, server replies SYN-ACK, client confirms ACK."),
                        q("q2", "What usually causes `ECONNREFUSED` on localhost:5432?", ["Nothing is listening on port 5432", "DNS expired globally", "TLS version mismatch", "Disk full"], 0, "The kernel sends RST when no socket listens on the target port."),
                        q("q3", "Which protocol provides ordered, retransmitted byte delivery?", ["TCP", "UDP", "ICMP", "ARP"], 0, "TCP guarantees ordered reliable delivery."),
                        q("q4", "What does TLS verify using the server's certificate chain?", ["Server authenticity / identity", "SQL schema validity", "CPU core count", "RAM speed"], 0, "Certificates bind a domain name to a trusted public key."),
                        q("q5", "Why use keep-alive connection pooling to PostgreSQL?", ["Avoid repeated TCP/TLS handshake latency", "Disable authentication", "Bypass indexes", "Skip transactions"], 0, "Pooling reuses warm connections safely."),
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
    trackSlug: "ai-and-data-engineering",
    trackTitle: "AI, Machine Learning & Data Engineering",
    trackDescription:
      "Production AI adapters, ML evaluation, data pipelines, and relational data modeling.",
    trackOrder: 2,
    course: {
      slug: "machine-learning-foundations",
      title: "Applied Machine Learning & Evaluation",
      description:
        "Build leak-free train/validation/test workflows, feature engineering, classification/regression metrics, and PyTorch foundations.",
      difficulty: "intermediate",
      estimatedMinutes: 130,
      sortOrder: 3,
      objectives: [
        "Prevent train-test data leakage across preprocessing steps.",
        "Evaluate classifiers beyond accuracy using precision, recall, and PR-AUC.",
      ],
      skillsCovered: ["machine-learning", "python"],
      technologies: ["Python", "scikit-learn", "PyTorch", "NumPy"],
      prerequisites: ["python-programming", "data-structures-and-algorithms"],
      subCourses: [
        {
          slug: "ml-evaluation-and-modeling",
          title: "Leak-Free Evaluation & Modeling",
          description: "Splitting, baselines, and calibration metrics.",
          sortOrder: 1,
          modules: [
            {
              slug: "train-test-and-metrics",
              title: "Validation Splits & Honest Metrics",
              sortOrder: 1,
              topics: [
                {
                  slug: "preventing-data-leakage",
                  title: "Preventing Train-Test Data Leakage",
                  description: "Why scalers and encoders must be fit solely on training folds.",
                  sortOrder: 1,
                  lesson: {
                    slug: "ml-leak-free-pipelines",
                    title: "Train/Test Splits & Data Leakage Prevention",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "scikit-learn Common Pitfalls & Pipeline Guide",
                        url: "https://scikit-learn.org/stable/common_pitfalls.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Data leakage occurs when information from outside the training split—such as test-set scaling statistics or future timestamps—influences model training.",
                      whyItExists:
                        "Models with leakage look 99% accurate in notebooks and fail completely on unseen production student or user traffic.",
                      analogy:
                        "Fitting a normalizer across the whole dataset before splitting is like memorizing the exam answer sheet while studying.",
                      howItIsUsed:
                        "Split data (time-ordered or stratified) first, wrap imputers/scalers inside a `Pipeline` fit only on `X_train`, and reserve the holdout `X_test` for one final unbiased evaluation.",
                      productionContext:
                        "For fraud, churn, or time-series forecasting, always split chronologically rather than randomly shuffling future records into training.",
                      learningObjectives: [
                        "Detect target and preprocessing leakage.",
                        "Use Pipeline transforms strictly inside cross-validation.",
                      ],
                      commonMistakes: [
                        "Calling `StandardScaler().fit_transform(X)` before `train_test_split`.",
                        "Reporting accuracy on imbalanced 99:1 datasets.",
                      ],
                      bestPractices: [
                        "Compare every complex model against a simple Dummy/Logistic baseline.",
                        "Version dataset splits alongside evaluation metrics.",
                      ],
                      keyTakeaways: [
                        "Split before transforming.",
                        "Match evaluation metrics (F1, PR-AUC, MAE) to domain cost.",
                      ],
                      practiceExercises: [
                        "Refactor a leaky scaling snippet into a scikit-learn `Pipeline` with 5-fold stratified CV.",
                      ],
                      relatedTopics: ["Ollama & Gemini Structured JSON", "SQL Indexing & Transactions"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "python",
                          title: "Leak-Free scikit-learn Pipeline",
                          code: `from sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)\npipe = make_pipeline(StandardScaler(), LogisticRegression())\npipe.fit(X_train, y_train)\nscore = pipe.score(X_test, y_test)`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why must `StandardScaler.fit()` run only on `X_train`?", ["To prevent test-set mean/variance from leaking into training", "To run faster on GPUs", "To delete missing values", "To encrypt labels"], 0, "Computing global statistics before splitting leaks test distribution."),
                        q("q2", "How should time-series forecasting splits be constructed?", ["Chronologically (past trains, future tests)", "Random row shuffling", "Duplicating test rows", "Dropping timestamps"], 0, "Random shuffles leak future observations into past training folds."),
                        q("q3", "When classes are 98% negative and 2% positive, which metric hides failure?", ["Raw accuracy", "Precision-Recall AUC", "Recall", "Confusion matrix"], 0, "Predicting all-negative achieves 98% accuracy while catching zero positives."),
                        q("q4", "What guarantees identical preprocessing between CV folds and inference?", ["scikit-learn Pipeline", "Global variables", "Manual CSV edits", "Random seeds alone"], 0, "Pipelines bind fit-on-train transforms cleanly."),
                        q("q5", "When should you inspect the final holdout test set?", ["Once after locking hyperparameters", "After every training epoch", "To pick features", "Never"], 0, "Repeated tuning on test converts it into a leaked training set."),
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
    trackSlug: "security-and-cloud",
    trackTitle: "Cybersecurity, Cloud & Systems Engineering",
    trackDescription:
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Networking, Databases, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "database-internals-and-dbre",
      title: "Database Internals, MVCC & Reliability (DBRE)",
      description:
        "Deep dive into Write-Ahead Logging (WAL), MVCC snapshots, lock contention, replication lag, and verified PITR restores.",
      difficulty: "advanced",
      estimatedMinutes: 120,
      sortOrder: 4,
      objectives: [
        "Explain MVCC tuple visibility and vacuum bloat management.",
        "Execute and verify point-in-time recovery drills safely.",
      ],
      skillsCovered: ["database-internals", "sql-postgres"],
      technologies: ["PostgreSQL", "WAL", "pg_dump", "EXPLAIN"],
      prerequisites: ["relational-databases-postgresql"],
      subCourses: [
        {
          slug: "postgres-engine-internals",
          title: "Storage, MVCC & Recovery",
          description: "WAL durability, isolation anomalies, and backup verification.",
          sortOrder: 1,
          modules: [
            {
              slug: "mvcc-wal-module",
              title: "MVCC, Write-Ahead Logging & Recovery",
              sortOrder: 1,
              topics: [
                {
                  slug: "mvcc-and-wal-durability",
                  title: "MVCC Snapshots & Write-Ahead Logging",
                  description: "How PostgreSQL provides concurrent reads without read locks.",
                  sortOrder: 1,
                  lesson: {
                    slug: "postgres-mvcc-and-wal",
                    title: "MVCC & WAL Crash Recovery in PostgreSQL",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "PostgreSQL Documentation — Concurrency Control",
                        url: "https://www.postgresql.org/docs/current/mvcc.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "MVCC (Multi-Version Concurrency Control) preserves row versions stamped with transaction IDs (`xmin`/`xmax`) so readers never block writers; WAL appends changes sequentially before returning `COMMIT`.",
                      whyItExists:
                        "Table locks under concurrent traffic destroy throughput, while updating B-tree pages directly on disk without WAL risks partial corruption on power loss.",
                      analogy:
                        "WAL is like writing every bank ledger entry in an append-only fireproof journal before updating display boards (heap pages).",
                      howItIsUsed:
                        "Inspect `EXPLAIN (ANALYZE, BUFFERS)`, monitor autovacuum dead tuples, verify `pg_stat_activity` locks before additive migrations, and rehearse restore drills into disposable databases.",
                      productionContext:
                        "An untested backup is not a backup: DBREs verify `pg_restore` checksums and PITR target timestamps in staging regularly.",
                      learningObjectives: [
                        "Explain why readers do not block writers under MVCC.",
                        "Describe how WAL guarantees durability and replication streaming.",
                      ],
                      commonMistakes: [
                        "Running `ALTER TABLE ...` with heavy rewrites on live tables without lock timeouts.",
                        "Assuming snapshots work without periodic restore verification.",
                      ],
                      bestPractices: [
                        "Use additive migrations and `SET lock_timeout = '3s'`.",
                        "Keep transactions short so autovacuum can reclaim dead tuples.",
                      ],
                      keyTakeaways: [
                        "MVCC isolates snapshots cleanly; autovacuum prevents bloat.",
                        "WAL enables crash recovery and streaming read replicas.",
                      ],
                      practiceExercises: [
                        "Run `EXPLAIN (ANALYZE, BUFFERS)` on an indexed vs unindexed `user_id` lookup.",
                      ],
                      relatedTopics: ["SQL Indexing & Transactions", "Idempotent Ingestion"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "sql",
                          title: "Safe Migration Lock Timeout & Query Plan",
                          code: `SET lock_timeout = '3000ms';\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT id, title FROM projects WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 20;`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "In MVCC, why don't `SELECT` queries block concurrent `UPDATE` writers?", ["Readers see a consistent snapshot of committed row versions", "MVCC disables ACID transactions", "Postgres stores only one row globally", "Reads bypass disks"], 0, "Each transaction reads row versions valid for its snapshot ID."),
                        q("q2", "What guarantees committed changes survive a crash before heap pages flush?", ["Write-Ahead Log (WAL)", "CSS tokens", "Browser cache", "Client retries"], 0, "WAL records are flushed to disk on commit and replayed on crash."),
                        q("q3", "What happens if long idle transactions hold snapshots open for hours?", ["Autovacuum cannot clean dead row versions, causing table bloat", "CPU halts immediately", "Indexes delete themselves", "SQL syntax changes"], 0, "Old snapshots block dead-tuple reclamation."),
                        q("q4", "Why set `lock_timeout` during schema migrations?", ["Avoid queueing behind slow locks and stalling production traffic", "Delete old rows", "Disable foreign keys", "Skip indexes"], 0, "Failing fast preserves live request availability."),
                        q("q5", "How do you prove a database backup works?", ["Perform and verify an actual test restore", "Check file extension only", "Assume cloud defaults", "Restart the web server"], 0, "Only a verified restore confirms recoverability."),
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
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "systems-programming-os-compilers",
      title: "Systems Programming, OS & Compiler Foundations",
      description:
        "Master virtual memory, threads and mutex invariants, process isolation, lexical scanning, and compiler AST/IR pipelines.",
      difficulty: "advanced",
      estimatedMinutes: 140,
      sortOrder: 1,
      objectives: [
        "Explain virtual address translation, page faults, and stack vs heap allocation.",
        "Eliminate race conditions and deadlocks using consistent lock ordering.",
      ],
      skillsCovered: ["os-compilers", "c-cpp", "data-structures"],
      technologies: ["C17", "Rust", "POSIX Threads", "LLVM"],
      prerequisites: ["data-structures-and-algorithms"],
      subCourses: [
        {
          slug: "os-memory-and-concurrency",
          title: "OS Memory, Processes & Compilers",
          description: "Virtual memory, synchronization, and compiler passes.",
          sortOrder: 1,
          modules: [
            {
              slug: "virtual-memory-and-locks",
              title: "Virtual Memory, Concurrency & AST Passes",
              sortOrder: 1,
              topics: [
                {
                  slug: "virtual-memory-and-deadlock-prevention",
                  title: "Virtual Address Spaces & Deadlock Prevention",
                  description: "How OS kernels isolate memory and prevent multi-lock deadlocks.",
                  sortOrder: 1,
                  lesson: {
                    slug: "os-virtual-memory-concurrency",
                    title: "Virtual Memory & Lock-Ordering Concurrency",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "OSTEP — Operating Systems: Three Easy Pieces",
                        url: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Virtual memory maps each process's private virtual addresses through kernel page tables onto physical RAM frames; deterministic lock ordering prevents circular wait deadlocks.",
                      whyItExists:
                        "Direct physical memory access would let any buggy program overwrite the kernel or another tenant; uncoordinated locks freeze multi-core services indefinitely.",
                      analogy:
                        "Virtual memory is like hotel room numbers—two guests can both have 'Desk 1' inside separate locked suites without touching each other's belongings.",
                      howItIsUsed:
                        "Sandboxed code runners use process isolation + cgroup memory limits, while multithreaded Rust/C++ engines enforce single ownership or strict lock acquisition hierarchies.",
                      productionContext:
                        "A container `OOMKilled` exit (`137`) happens when heap allocations cross the kernel's cgroup memory ceiling.",
                      learningObjectives: [
                        "Trace virtual-to-physical page translation and TLB caching.",
                        "Apply total lock ordering to break circular-wait deadlocks.",
                      ],
                      commonMistakes: [
                        "Acquiring lock A -> B in one thread and B -> A in another.",
                        "Returning pointers to stack-allocated local variables in C/C++.",
                      ],
                      bestPractices: [
                        "Enforce deterministic lock order or message-passing channels.",
                        "Compile with `-Wall -Wextra -fsanitize=address,undefined` during testing.",
                      ],
                      keyTakeaways: [
                        "Page tables isolate processes cleanly.",
                        "Breaking any Coffman condition (especially circular wait) prevents deadlocks.",
                      ],
                      practiceExercises: [
                        "Fix an A-B / B-A mutex transfer deadlock into ordered resource locking.",
                      ],
                      relatedTopics: ["Embedded Static Buffers & Interrupts", "Process Isolation & Sandbox Limits"],
                      estimatedMinutes: 30,
                      codeExamples: [
                        {
                          language: "c",
                          title: "Deadlock-Free Lock Ordering by Account ID",
                          code: `void transfer(Account *from, Account *to, int amount) {\n  Account *first = from->id < to->id ? from : to;\n  Account *second = from->id < to->id ? to : from;\n  pthread_mutex_lock(&first->lock);\n  pthread_mutex_lock(&second->lock);\n  from->balance -= amount;\n  to->balance += amount;\n  pthread_mutex_unlock(&second->lock);\n  pthread_mutex_unlock(&first->lock);\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What prevents Process A from reading Process B's RAM directly?", ["Per-process virtual address spaces & page tables", "CSS classes", "JSON parsing", "DNS TTL"], 0, "Hardware MMU + OS page tables isolate virtual address spaces."),
                        q("q2", "How does consistent lock ordering (`idA < idB`) prevent deadlocks?", ["It eliminates circular wait", "It deletes threads", "It disables caching", "It skips mutexes"], 0, "All threads acquire locks in the same global order, breaking cycles."),
                        q("q3", "What does Linux exit code 137 (`SIGKILL`) often indicate in containers?", ["Out-of-memory kill (`OOMKilled`)", "Syntax error in JSON", "200 OK", "DNS cached"], 0, "Exceeding cgroup memory limits triggers SIGKILL (128+9=137)."),
                        q("q4", "Which compiler sanitizer catches out-of-bounds heap/stack reads in C/C++?", ["AddressSanitizer (`-fsanitize=address`)", "Prettier", "Tailwind", "pg_dump"], 0, "ASan instruments memory accesses for bounds/use-after-free bugs."),
                        q("q5", "What is a dangling pointer?", ["A pointer referencing freed or out-of-scope stack memory", "An HTTPS redirect", "A SQL foreign key", "An array index 0"], 0, "Dereferencing freed/popped memory causes undefined behavior."),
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
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "iot-edge-and-telemetry",
      title: "IoT Edge Architecture, MQTT & Telemetry",
      description:
        "Design resilient connected devices using MQTT QoS levels, bounded ring buffers, TLS provisioning, and safe OTA firmware updates.",
      difficulty: "intermediate",
      estimatedMinutes: 100,
      sortOrder: 2,
      objectives: [
        "Select appropriate MQTT QoS levels (0, 1, 2) for sensor vs command traffic.",
        "Implement A/B dual-bank OTA updates with rollback protection.",
      ],
      skillsCovered: ["iot-edge", "c-cpp", "networking-core"],
      technologies: ["MQTT", "TLS", "ESP32", "CoAP"],
      prerequisites: ["embedded-c-and-rtos"],
      subCourses: [
        {
          slug: "iot-connectivity-and-ota",
          title: "Edge Telemetry & Fleet Updates",
          description: "Resilient pub/sub telemetry and signed firmware rollouts.",
          sortOrder: 1,
          modules: [
            {
              slug: "mqtt-and-ota-module",
              title: "MQTT QoS & Signed OTA Updates",
              sortOrder: 1,
              topics: [
                {
                  slug: "mqtt-qos-and-offline-buffering",
                  title: "MQTT QoS Levels & Offline Telemetry Buffering",
                  description: "Handle intermittent Wi-Fi/cellular links without dropping critical readings.",
                  sortOrder: 1,
                  lesson: {
                    slug: "iot-mqtt-qos-telemetry",
                    title: "MQTT QoS & Resilient Edge Buffering",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "OASIS MQTT Version 5.0 Specification",
                        url: "https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "MQTT is a lightweight publish/subscribe telemetry protocol over TCP/TLS offering QoS 0 (at-most-once), QoS 1 (at-least-once with PUBACK), and QoS 2 (exactly-once).",
                      whyItExists:
                        "Edge microcontrollers operate on constrained batteries and flaky cellular/Wi-Fi connections where heavy HTTP polling wastes bandwidth.",
                      analogy:
                        "QoS 0 is tossing a postcard; QoS 1 is certified mail requiring a signed receipt (`PUBACK`) even if you must resend until confirmed.",
                      howItIsUsed:
                        "Store sensor samples in a fixed flash/RAM ring buffer with UTC timestamps when offline, publish under QoS 1 with idempotency keys on reconnect, and verify cryptographic signatures before booting OTA firmware images.",
                      productionContext:
                        "QoS 1 can deliver duplicate messages on reconnect—always deduplicate telemetry on the backend using `(device_id, sequence_id)`.",
                      learningObjectives: [
                        "Choose between QoS 0 and QoS 1 with backend idempotency.",
                        "Prevent fleet bricking using dual-slot OTA rollback.",
                      ],
                      commonMistakes: [
                        "Embedding shared symmetric secrets identically in every device.",
                        "Assuming QoS 1 prevents duplicate messages.",
                      ],
                      bestPractices: [
                        "Provision unique per-device X.509 client certificates.",
                        "Require A/B partition health self-check before committing OTA boot.",
                      ],
                      keyTakeaways: [
                        "Pair MQTT QoS 1 with idempotent backend ingestion.",
                        "Verify cryptographic signatures and rollback safety on every OTA update.",
                      ],
                      practiceExercises: [
                        "Design an idempotent telemetry table key for out-of-order MQTT QoS 1 deliveries.",
                      ],
                      relatedTopics: ["Embedded Static Buffers & Interrupts", "Idempotent Ingestion"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "json",
                          title: "Idempotent Edge Telemetry Payload",
                          code: `{\n  "deviceId": "node-42a",\n  "seq": 1094,\n  "recordedAt": "2026-12-19T05:00:00Z",\n  "tempC": 28.4\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What delivery guarantee does MQTT QoS 1 provide?", ["At-least-once delivery", "At-most-once", "Zero latency", "Unencrypted broadcast"], 0, "QoS 1 retries until PUBACK, so duplicates can occur."),
                        q("q2", "How should your backend handle duplicate QoS 1 sensor payloads?", ["Deduplicate using a unique (device_id, seq) key", "Crash the server", "Average random numbers", "Drop TLS"], 0, "Natural deduplication keys make retries idempotent."),
                        q("q3", "Why do OTA updates use A/B partitions with rollback?", ["Automatically revert to working firmware if the new image fails health check", "Double power draw", "Remove device IDs", "Skip signatures"], 0, "Dual-bank OTA prevents permanently bricked remote devices."),
                        q("q4", "Why avoid sharing one hardcoded TLS private key across 10,000 devices?", ["Compromising one device compromises the entire fleet", "Keys expire faster", "Buffers shrink", "MQTT stops working"], 0, "Unique per-device identities allow individual revocation."),
                        q("q5", "What does a ring buffer do when the link drops?", ["Stores bounded recent readings without unbounded malloc", "Reboots the CPU", "Deletes history immediately", "Switches to HTTP/0.9"], 0, "Bounded ring buffers avoid OOM crashes during outages."),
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

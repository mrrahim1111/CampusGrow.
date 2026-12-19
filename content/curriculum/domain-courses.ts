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

export const DOMAIN_SPECIFIC_COURSES: ExtraCourseSeed[] = [
  {
    trackSlug: "security-and-cloud",
    trackTitle: "Cybersecurity, Cloud & Systems Engineering",
    trackDescription:
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Mobile, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "cybersecurity-and-network-defense",
      title: "Cybersecurity, Threat Modeling & Network Defense",
      description:
        "Learn threat modeling, OWASP vulnerabilities, TLS/PKI, and defensive monitoring for security roles.",
      difficulty: "intermediate",
      estimatedMinutes: 110,
      sortOrder: 1,
      objectives: [
        "Identify top application vulnerabilities (IDOR, XSS, CSRF, Injection).",
        "Design threat models with least privilege and defense-in-depth.",
      ],
      skillsCovered: ["app-security", "networking-core", "http-apis"],
      technologies: ["OWASP", "TLS 1.3", "HTTP Headers"],
      prerequisites: ["http-and-backend-foundations"],
      subCourses: [
        {
          slug: "defensive-appsec",
          title: "Application & Network Defense",
          description: "Threat modeling, OWASP Top 10, and secure defaults.",
          sortOrder: 1,
          modules: [
            {
              slug: "threat-modeling-module",
              title: "Threat Modeling & Defense in Depth",
              sortOrder: 1,
              topics: [
                {
                  slug: "stride-threat-modeling",
                  title: "STRIDE Threat Modeling",
                  description: "Systematic identification of spoofing, tampering, and elevation risks.",
                  sortOrder: 1,
                  lesson: {
                    slug: "stride-threat-modeling-basics",
                    title: "STRIDE Threat Modeling for Web & API Systems",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "OWASP Threat Modeling Cheat Sheet",
                        url: "https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "STRIDE is a structured threat-modeling framework covering Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege.",
                      whyItExists:
                        "Reviewing code line-by-line misses architectural blind spots. Threat modeling surfaces trust boundaries before a feature ships.",
                      analogy:
                        "STRIDE is like inspecting building blueprints for unlocked side doors, missing fire alarms, and weak safes before pouring concrete.",
                      howItIsUsed:
                        "Diagram every trust boundary (browser -> API -> DB -> sandbox), walk through each STRIDE category per flow, and assign concrete mitigations (sessions, validation, ownership, rate limits).",
                      productionContext:
                        "In CampusGrow, AI endpoints and code execution sandboxes are high-value boundaries requiring rate limits, daily quotas, and strict process isolation.",
                      learningObjectives: [
                        "Map trust boundaries across client, API, database, and external services.",
                        "Classify threats using the six STRIDE categories.",
                        "Select concrete engineering mitigations for each threat.",
                      ],
                      commonMistakes: [
                        "Assuming internal APIs don't need authorization checks.",
                        "Treating client-side UI hiding as a security boundary.",
                      ],
                      bestPractices: [
                        "Run a 15-minute threat check on every new endpoint or integration.",
                        "Pair every mitigation with an automated negative test.",
                      ],
                      keyTakeaways: [
                        "Every trust boundary needs authentication, validation, and least privilege.",
                        "Threat modeling catches architectural flaws early when fixes are cheap.",
                      ],
                      practiceExercises: [
                        "List one STRIDE risk and mitigation for a file upload endpoint.",
                      ],
                      relatedTopics: ["Authentication & Server-Side Sessions", "Authorization & Object Ownership"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "text",
                          title: "Trust Boundary Checklist",
                          code: `Browser -> [TLS + Zod Validation + Session Auth + Ownership Check] -> Postgres\nAPI -> [Rate Limit + Quota + Adapter] -> External AI / Sandbox`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What does the 'E' in STRIDE stand for?", ["Encryption", "Elevation of Privilege", "Error Logging", "Execution"], 1, "Elevation of Privilege occurs when a lower-privileged user gains higher access."),
                        q("q2", "Which STRIDE threat does HttpOnly session cookies mitigate?", ["Spoofing", "Denial of Service", "Disk Failure", "CSS Overflow"], 0, "Preventing XSS cookie theft blocks attackers from impersonating users."),
                        q("q3", "Which control directly mitigates Denial of Service on AI endpoints?", ["Rate limits and daily quotas", "Dark mode", "JSON indentation", "Larger fonts"], 0, "Bounding requests prevents resource and cost exhaustion."),
                        q("q4", "When is the best time to threat model a feature?", ["During design before shipping", "Only after a breach", "Never", "Only in CSS"], 0, "Early threat modeling prevents costly rewrites."),
                        q("q5", "What does 'Tampering' refer to in STRIDE?", ["Unauthorized modification of data in transit or at rest", "Logging in with Google", "Slow SQL indexes", "Deleting unit tests"], 0, "Tampering breaks data integrity."),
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
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Mobile, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "cloud-containers-and-devops",
      title: "Cloud Infrastructure, Containers & CI/CD",
      description:
        "Master Linux containers, environment separation, CI/CD quality gates, and observability.",
      difficulty: "intermediate",
      estimatedMinutes: 100,
      sortOrder: 2,
      objectives: [
        "Package reproducible workloads in containers without embedding secrets.",
        "Build CI pipelines enforcing typecheck, lint, test, and migration safety.",
      ],
      skillsCovered: ["docker-linux", "cloud-infra", "ci-cd"],
      technologies: ["Docker", "PostgreSQL", "GitHub Actions"],
      prerequisites: ["http-and-backend-foundations"],
      subCourses: [
        {
          slug: "containers-and-pipelines",
          title: "Containers & Deployment Automation",
          description: "Dockerfiles, multi-environment config, and CI gates.",
          sortOrder: 1,
          modules: [
            {
              slug: "docker-fundamentals-module",
              title: "Containerization & Environment Separation",
              sortOrder: 1,
              topics: [
                {
                  slug: "immutable-container-images",
                  title: "Immutable Container Images & Secret Hygiene",
                  description: "Separating build artifacts from runtime environment configuration.",
                  sortOrder: 1,
                  lesson: {
                    slug: "immutable-containers-env-separation",
                    title: "Immutable Containers & Environment Separation",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Docker Official Docs — Best Practices for Writing Dockerfiles",
                        url: "https://docs.docker.com/build/building/best-practices/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "An immutable container image packages your application code and runtime dependencies into a reproducible snapshot, while environment-specific secrets are injected only at runtime.",
                      whyItExists:
                        "Baking `.env` secrets into Docker images leaks credentials to anyone who pulls the image and forces rebuilding images for staging vs. production.",
                      analogy:
                        "A container image is a sealed shipping container; environment variables are the destination manifest handed to the port when it arrives.",
                      howItIsUsed:
                        "Use `.dockerignore` to exclude `.env*` and `node_modules`, run as a non-root user inside the container, and inject `DATABASE_URL` per environment (dev, staging, prod).",
                      productionContext:
                        "Always keep development, staging, and production databases and credentials completely isolated.",
                      learningObjectives: [
                        "Explain why secrets must never be baked into container layers.",
                        "Apply `.dockerignore` and non-root container execution.",
                      ],
                      commonMistakes: [
                        "Running `COPY . .` without `.dockerignore`, copying `.env.local` into the image.",
                        "Running Node or Python processes as root inside containers.",
                      ],
                      bestPractices: [
                        "Use multi-stage Docker builds to minimize attack surface and image size.",
                        "Verify health checks (`/api/health`) before shifting production traffic.",
                      ],
                      keyTakeaways: [
                        "Build once, configure per environment at runtime.",
                        "Never share credentials across dev, staging, and production.",
                      ],
                      practiceExercises: [
                        "Review CampusGrow's docker-compose.yml and list which variables stay out of Git.",
                      ],
                      relatedTopics: ["Isolated Code Execution Sandboxes"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "dockerfile",
                          title: "Non-root container user pattern",
                          code: `FROM node:22-alpine\nWORKDIR /app\nUSER node`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why should .env.local never be copied into a Docker image?", ["It leaks secrets into image layers and breaks environment separation", "Docker forbids text files", "It disables CSS", "It breaks SQL"], 0, "Image layers persist in registries and inspect commands."),
                        q("q2", "What does .dockerignore prevent?", ["Copying secrets, logs, and local build artifacts into the build context", "Running npm install", "Starting PostgreSQL", "Creating migrations"], 0, ".dockerignore keeps sensitive and bulky local files out of images."),
                        q("q3", "Why run containers as a non-root user?", ["Reduces blast radius if the app process is compromised", "Makes TypeScript faster", "Removes need for HTTPS", "Enables dark mode"], 0, "Principle of least privilege."),
                        q("q4", "What is a multi-stage Docker build used for?", ["Keeping build compilers out of the final lean production image", "Running 2 databases at once", "Skipping tests", "Bypassing health checks"], 0, "Smaller images have fewer CVEs and faster deploys."),
                        q("q5", "How should dev, staging, and production databases be configured?", ["Completely separate instances and credentials", "One shared database", "Hardcoded in React", "Stored in localStorage"], 0, "Environment isolation protects production data."),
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
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Mobile, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "software-testing-and-qa",
      title: "Software Testing & Automated QA",
      description:
        "Design unit tests, integration tests, E2E browser journeys, and accessibility verification.",
      difficulty: "intermediate",
      estimatedMinutes: 80,
      sortOrder: 3,
      objectives: [
        "Choose between unit, integration, and end-to-end tests effectively.",
        "Test authorization failures and edge cases, not just happy paths.",
      ],
      skillsCovered: ["testing-qa", "typescript"],
      technologies: ["Vitest", "Playwright"],
      prerequisites: ["http-and-backend-foundations"],
      subCourses: [
        {
          slug: "automated-verification",
          title: "Testing Pyramid & Verification",
          description: "Fast deterministic unit tests and critical browser flows.",
          sortOrder: 1,
          modules: [
            {
              slug: "unit-and-e2e-module",
              title: "Unit, Integration & E2E Testing",
              sortOrder: 1,
              topics: [
                {
                  slug: "testing-authorization-and-edge-cases",
                  title: "Testing Business Rules & Authorization Edge Cases",
                  description: "Writing deterministic Vitest specs for scoring, limits, and access denial.",
                  sortOrder: 1,
                  lesson: {
                    slug: "deterministic-unit-testing",
                    title: "Deterministic Unit Testing for Business Logic",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Vitest Official Guide",
                        url: "https://vitest.dev/guide/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Unit testing verifies individual pure functions and business rules in isolation with deterministic inputs and explicit assertions.",
                      whyItExists:
                        "Manual clicking misses regressions in edge cases (like birthday boundary checks for 16+ eligibility or off-by-one quiz scores).",
                      analogy:
                        "Unit tests are like testing a car's brakes on a bench before driving it onto the highway.",
                      howItIsUsed:
                        "Extract pure functions (such as `calculateAgeFromDob` or `scoreKnowledgeCheck`), pass explicit reference dates/fixtures, and assert both passing and failing cases.",
                      productionContext:
                        "Never test against live production databases or depend on the system clock without passing a `referenceDate` argument.",
                      learningObjectives: [
                        "Write deterministic assertions without flaky wall-clock dependencies.",
                        "Verify both allowed and denied error branches.",
                      ],
                      commonMistakes: [
                        "Testing only the happy path and skipping boundary cases.",
                        "Relying on `new Date()` directly inside unit tests.",
                      ],
                      bestPractices: [
                        "Inject clocks or external adapters so unit tests stay fast and pure.",
                        "Run `npm run test` after every final edit before reporting completion.",
                      ],
                      keyTakeaways: [
                        "Pure business functions make testing fast and reliable.",
                        "Always assert edge boundaries and failure states.",
                      ],
                      practiceExercises: [
                        "Inspect `lib/validation/age.test.ts` and add a leap-day edge case.",
                      ],
                      relatedTopics: ["Server-Side Input Validation"],
                      estimatedMinutes: 20,
                      codeExamples: [
                        {
                          language: "typescript",
                          title: "Boundary test with fixed reference date",
                          code: `const ref = new Date("2026-12-09T00:00:00Z");\nexpect(isEligibleStudentAge("2010-12-10", ref)).toBe(false);\nexpect(isEligibleStudentAge("2010-12-09", ref)).toBe(true);`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why pass a fixed referenceDate in age-calculation tests?", ["To prevent tests from breaking as calendar years pass", "To skip TypeScript", "To query Postgres", "To format CSS"], 0, "Fixed dates make tests deterministic forever."),
                        q("q2", "What should authorization tests verify?", ["Both allowed access and denied/unauthorized access", "Only admin login", "Only CSS colors", "Only happy paths"], 0, "Security regressions often happen in missing denial checks."),
                        q("q3", "When should you claim a test suite passed?", ["Only after running it after your final edit and observing all assertions pass", "Before editing files", "From memory", "After linting only"], 0, "Verified engineering requires running checks after the final edit."),
                        q("q4", "What makes unit tests fast?", ["Testing pure logic without network or external DB round trips", "Using sleep(5000)", "Running full browser video recording on every function", "Disabling assertions"], 0, "Isolation keeps unit suites sub-second."),
                        q("q5", "Which tool runs CampusGrow's unit tests?", ["Vitest", "jQuery", "Bootstrap", "Webpack 1"], 0, "CampusGrow uses Vitest for fast TypeScript unit/integration tests."),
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
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Mobile, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "embedded-c-and-rtos",
      title: "Embedded Systems, C & Real-Time Firmware",
      description:
        "Learn deterministic memory handling, hardware registers, interrupts, and RTOS tasks.",
      difficulty: "advanced",
      estimatedMinutes: 110,
      sortOrder: 4,
      objectives: [
        "Manage static memory safely without unbounded heap allocation.",
        "Understand interrupt service routines and RTOS task scheduling.",
      ],
      skillsCovered: ["c-cpp", "data-structures"],
      technologies: ["C17", "FreeRTOS", "MQTT"],
      prerequisites: ["arrays-contiguous-memory"],
      subCourses: [
        {
          slug: "firmware-foundations",
          title: "Deterministic C & Firmware",
          description: "Memory safety, interrupts, and real-time scheduling.",
          sortOrder: 1,
          modules: [
            {
              slug: "deterministic-memory-module",
              title: "Static Memory & Interrupt Safety",
              sortOrder: 1,
              topics: [
                {
                  slug: "static-buffers-and-isr",
                  title: "Static Buffers & Interrupt Service Routines",
                  description: "Avoiding fragmentation and race conditions on microcontrollers.",
                  sortOrder: 1,
                  lesson: {
                    slug: "embedded-static-buffers-isr",
                    title: "Static Buffers & Interrupt Safety in Embedded C",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "FreeRTOS Official Documentation",
                        url: "https://www.freertos.org/Documentation/RTOS_book.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Embedded firmware runs on microcontrollers with kilobytes of RAM and strict timing deadlines, relying on pre-allocated static buffers and short Interrupt Service Routines (ISRs).",
                      whyItExists:
                        "Dynamic `malloc()` fragmentation or slow blocking code inside an interrupt can crash safety-critical hardware or drop sensor frames.",
                      analogy:
                        "An ISR is like an emergency pager: you note the alert in a ring buffer and return immediately so the main responders can process it safely.",
                      howItIsUsed:
                        "Allocate fixed-size ring buffers at compile time, mark shared hardware flags `volatile`, and defer heavy work from ISRs to RTOS tasks via queues.",
                      productionContext:
                        "Always bound loop iterations and use watchdogs so firmware recovers cleanly from transient hardware faults.",
                      learningObjectives: [
                        "Explain why microcontrollers prefer static allocation over heap malloc.",
                        "Design short ISRs that hand off data to RTOS tasks.",
                      ],
                      commonMistakes: [
                        "Calling `printf()` or `malloc()` inside an interrupt handler.",
                        "Forgetting `volatile` on variables modified by hardware or ISRs.",
                      ],
                      bestPractices: [
                        "Keep ISRs minimal: read register, push to lock-free queue, exit.",
                        "Enable hardware watchdog timers in production firmware.",
                      ],
                      keyTakeaways: [
                        "Determinism and bounded memory keep embedded devices reliable.",
                        "Keep interrupts fast and defer processing to tasks.",
                      ],
                      practiceExercises: [
                        "Sketch a fixed-size 16-byte ring buffer struct in C.",
                      ],
                      relatedTopics: ["Arrays & Contiguous Memory"],
                      estimatedMinutes: 30,
                      codeExamples: [
                        {
                          language: "c",
                          title: "Volatile flag shared with an ISR",
                          code: `volatile bool sensor_ready = false;\nvoid SENSOR_IRQHandler(void) {\n  sensor_ready = true;\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why should dynamic malloc() generally be avoided in tight embedded firmware?", ["Heap fragmentation and unpredictable allocation timing", "C forbids pointers", "RAM becomes read-only", "Compilers reject loops"], 0, "Static buffers guarantee predictable memory usage."),
                        q("q2", "What does the volatile keyword tell the C compiler?", ["Do not optimize away reads/writes because hardware or an ISR may change it", "Store the variable on disk", "Encrypt the value", "Allocate on heap"], 0, "volatile prevents stale register caching."),
                        q("q3", "Why must Interrupt Service Routines (ISRs) stay as short as possible?", ["Long ISRs block other interrupts and break real-time deadlines", "ISRs cannot use booleans", "Watchdogs require slow ISRs", "Variables disappear"], 0, "Defer heavy work to RTOS worker tasks."),
                        q("q4", "What is a ring (circular) buffer ideal for?", ["Streaming sensor or UART bytes in fixed memory", "Sorting arbitrary strings", "Running SQL queries", "Rendering HTML"], 0, "Fixed memory with O(1) enqueue/dequeue."),
                        q("q5", "What is the role of a hardware watchdog timer?", ["Resets the device if firmware hangs or deadlocks", "Measures battery voltage", "Compiles C code", "Connects Wi-Fi"], 0, "Watchdogs recover unattended embedded devices."),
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
      "Specialized reusable courses for Cybersecurity, Cloud/DevOps, Mobile, Embedded, and QA paths.",
    trackOrder: 3,
    course: {
      slug: "mobile-app-engineering",
      title: "Mobile Application Engineering",
      description:
        "Build responsive mobile architectures, offline-resilient state, and secure token storage.",
      difficulty: "intermediate",
      estimatedMinutes: 90,
      sortOrder: 5,
      objectives: [
        "Store auth tokens in hardware-backed secure storage instead of plain preferences.",
        "Handle offline networks, loading states, and mobile touch targets.",
      ],
      skillsCovered: ["http-apis", "app-security", "typescript"],
      technologies: ["REST APIs", "Keychain / Keystore", "Flutter / React Native"],
      prerequisites: ["http-and-backend-foundations"],
      subCourses: [
        {
          slug: "mobile-architecture",
          title: "Mobile Client Architecture & Security",
          description: "API contracts, offline resilience, and secure storage.",
          sortOrder: 1,
          modules: [
            {
              slug: "mobile-security-module",
              title: "Secure Storage & Resilient Networking",
              sortOrder: 1,
              topics: [
                {
                  slug: "mobile-token-storage",
                  title: "Mobile Token Storage & Offline States",
                  description: "Protecting session credentials on iOS and Android devices.",
                  sortOrder: 1,
                  lesson: {
                    slug: "mobile-secure-storage-networking",
                    title: "Secure Token Storage & Network Resilience on Mobile",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "OWASP Mobile Application Security (MASVS)",
                        url: "https://mas.owasp.org/MASVS/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Mobile security stores authentication tokens inside platform hardware-backed encrypted storage (iOS Keychain / Android Keystore) and pairs stable backend API contracts with explicit offline/retry states.",
                      whyItExists:
                        "Mobile networks drop frequently, and plain SharedPreferences/UserDefaults can be extracted on compromised devices.",
                      analogy:
                        "Plain local storage is an unlocked glovebox; Keychain/Keystore is a biometric safe bolted inside the vehicle.",
                      howItIsUsed:
                        "Consume versioned JSON APIs with clear error envelopes, store tokens only in encrypted Keychain/Keystore, and handle timeouts and retries cleanly.",
                      productionContext:
                        "CampusGrow's stable API contracts (`docs/api-contracts.md`) are designed so future Flutter or native mobile clients can share the exact same backend safely.",
                      learningObjectives: [
                        "Choose encrypted Keychain/Keystore over plain device storage.",
                        "Design mobile UI states for loading, offline errors, and retries.",
                      ],
                      commonMistakes: [
                        "Hardcoding API secrets inside mobile app bundles (which can be decompiled).",
                        "Storing session tokens in unencrypted plaintext files.",
                      ],
                      bestPractices: [
                        "Use HTTPS/TLS everywhere and keep provider keys strictly on the backend.",
                        "Design comfortable touch targets and zero horizontal overflow.",
                      ],
                      keyTakeaways: [
                        "Mobile binaries are untrusted client environments—keep secrets on the server.",
                        "Pair stable API error envelopes with clear retry UI.",
                      ],
                      practiceExercises: [
                        "Review CampusGrow's `/api/profile` and `/api/dashboard` contracts for mobile readiness.",
                      ],
                      relatedTopics: ["Authentication & Server-Side Sessions"],
                      estimatedMinutes: 20,
                      codeExamples: [
                        {
                          language: "text",
                          title: "Mobile API Error Envelope",
                          code: `{ "error": { "code": "RATE_LIMITED", "message": "Please retry shortly.", "requestId": "..." } }`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Where should auth tokens be stored on iOS and Android?", ["Plaintext JSON files", "Encrypted Keychain / Keystore", "Hardcoded in source code", "Image metadata"], 1, "Hardware-backed encrypted storage protects tokens at rest."),
                        q("q2", "Can a mobile app safely embed a server AI provider key inside its binary?", ["Yes", "No, mobile binaries can be unpacked and inspected", "Only on Android", "Only in release builds"], 1, "Never ship private provider keys inside client apps."),
                        q("q3", "Why are stable API error envelopes helpful for mobile clients?", ["Apps can display predictable retry and offline messages", "They remove TLS", "They disable JSON", "They shrink PNGs"], 0, "Consistent `{ error: { code, message } }` simplifies client error handling."),
                        q("q4", "What UI states should every mobile data screen implement?", ["Loading, empty, error/retry, and success", "Only success", "Blank screen on error", "Infinite spinner"], 0, "Mobile networks require resilient state handling."),
                        q("q5", "Why enforce HTTPS on mobile API calls?", ["Prevents eavesdropping and tampering on public Wi-Fi/cellular networks", "Makes JSON uppercase", "Replaces authentication", "Speeds up battery drain"], 0, "Transport encryption protects tokens and user data in transit."),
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

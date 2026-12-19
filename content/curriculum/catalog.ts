import type { LessonContentPayload } from "@/server/db/schema";

export interface SeedLesson {
  slug: string;
  title: string;
  sortOrder: number;
  content: LessonContentPayload;
}

export interface SeedModule {
  slug: string;
  title: string;
  sortOrder: number;
  lessons: SeedLesson[];
}

export interface SeedCourse {
  slug: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  sortOrder: number;
  modules: SeedModule[];
}

export interface SeedTrack {
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  courses: SeedCourse[];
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
    options: options.map((label, idx) => ({
      key: keys[idx]!,
      label,
    })),
    correctOptionKey: keys[correctIndex]!,
    explanation,
  };
}

function buildLesson(
  slug: string,
  title: string,
  sortOrder: number,
  data: {
    whatItIs: string;
    whyItExists: string;
    analogy: string;
    howItIsUsed: string;
    productionContext: string;
    codeExample: { language: string; title: string; code: string };
    knowledgeCheck: LessonContentPayload["knowledgeCheck"];
  },
): SeedLesson {
  return {
    slug,
    title,
    sortOrder,
    content: {
      whatItIs: data.whatItIs,
      whyItExists: data.whyItExists,
      howItIsUsed: data.howItIsUsed,
      conceptExplanation: data.whatItIs,
      analogy: data.analogy,
      internalMechanics: data.howItIsUsed,
      productionContext: data.productionContext,
      codeExamples: [data.codeExample],
      knowledgeCheck: data.knowledgeCheck,
    },
  };
}

export const CURRICULUM_CATALOG: SeedTrack[] = [
  {
    slug: "cs-foundations",
    title: "Computer Science & Engineering Foundations",
    description:
      "Focused, single-topic lessons covering HTTP, validation, security, data structures, and relational databases.",
    sortOrder: 1,
    courses: [
      {
        slug: "http-and-backend-foundations",
        title: "HTTP & Backend Foundations",
        description:
          "Understand HTTP requests, server-side validation, sessions, and object ownership one topic at a time.",
        difficulty: "beginner",
        estimatedMinutes: 100,
        sortOrder: 1,
        modules: [
          {
            slug: "web-requests-and-security",
            title: "Requests, Validation, Sessions & Ownership",
            sortOrder: 1,
            lessons: [
              buildLesson(
                "how-http-requests-work",
                "How HTTP Requests & Responses Work",
                1,
                {
                  whatItIs:
                    "HTTP (Hypertext Transfer Protocol) is the request-response protocol that lets a client (browser or mobile app) ask a server for data or trigger an action and receive a status code plus a structured body.",
                  whyItExists:
                    "Clients and servers run on completely different machines and platforms. HTTP provides one universal contract—methods, headers, URLs, and status codes—so any client can talk to any backend.",
                  analogy:
                    "Think of HTTP like ordering at a counter: your order slip specifies what you want (method + URL) and any dietary notes (headers + body); the kitchen returns your dish with a clear receipt status (200 OK, 404 Not Found).",
                  howItIsUsed:
                    "A client sends an HTTP method (GET to read, POST to create, PUT/PATCH to update, DELETE to remove) to a route path. The server parses the request, runs logic, and returns a status code (2xx success, 4xx client error, 5xx server error) along with JSON.",
                  productionContext:
                    "Always return accurate status codes and consistent JSON error envelopes. Never return 200 OK with an error string inside the body, and never expose raw stack traces in 500 responses.",
                  codeExample: {
                    language: "typescript",
                    title: "Clean Next.js GET route handler",
                    code: `export async function GET() {\n  return Response.json(\n    { status: "ok", timestamp: new Date().toISOString() },\n    { status: 200 },\n  );\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "Which HTTP method is used to read data without modifying server state?", ["POST", "GET", "DELETE", "PATCH"], 1, "GET is safe and idempotent for reading resources."),
                    q("q2", "What does a 4xx HTTP status code indicate?", ["Server crash", "Client-side request or auth error", "Redirect", "Database success"], 1, "4xx codes mean the client sent an invalid or unauthorized request."),
                    q("q3", "What does 201 Created communicate?", ["Resource deleted", "A new resource was successfully created", "Validation failed", "Server timed out"], 1, "201 indicates successful creation of a new resource."),
                    q("q4", "Why should APIs avoid returning raw stack traces in 500 responses?", ["Browsers block JSON", "Stack traces leak internal paths and implementation details", "HTTP forbids strings", "It slows CSS"], 1, "Hiding internals prevents attackers from mapping your system."),
                    q("q5", "Which HTTP method is idempotent when replacing a full resource?", ["POST", "PUT", "CONNECT", "TRACE"], 1, "Repeating an identical PUT leaves the target resource in the same state."),
                  ],
                },
              ),
              buildLesson(
                "server-side-input-validation",
                "Server-Side Input Validation",
                2,
                {
                  whatItIs:
                    "Server-side input validation is the process of checking every incoming request body, query parameter, and route parameter against a strict schema before your application uses it.",
                  whyItExists:
                    "Browser form checks can be bypassed in seconds using curl, Postman, or browser DevTools. Without server-side validation, malformed or malicious data can corrupt your database or crash services.",
                  analogy:
                    "Client validation is a helpful spell-checker before you print a form; server validation is the official desk clerk who verifies every field before filing it.",
                  howItIsUsed:
                    "Define a Zod schema once in a shared module, parse `await req.json()` with `safeParse()`, and immediately return `400 Bad Request` with a clear error message if validation fails.",
                  productionContext:
                    "Validate string lengths, numeric bounds (e.g., semester 1..12), enums, and age rules (16+) on the server. Never pass unvalidated `req.body` directly into an ORM `insert()` or `update()`.",
                  codeExample: {
                    language: "typescript",
                    title: "Validating request JSON with Zod",
                    code: `const parsed = profileSchema.safeParse(await req.json());\nif (!parsed.success) {\n  throw new AppError("BAD_REQUEST", parsed.error.issues[0]?.message ?? "Invalid input", 400);\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "Why is browser-only validation insufficient for security?", ["Browsers are slow", "Anyone can send raw HTTP requests bypassing the UI", "Zod only runs in Node", "CSS hides errors"], 1, "Attackers can call your API directly without using your frontend form."),
                    q("q2", "What status code should failed schema validation return?", ["200", "400", "401", "503"], 1, "400 Bad Request signals invalid client input."),
                    q("q3", "What is the benefit of sharing Zod schemas between client and server?", ["Skips database migrations", "Single source of truth for validation rules and TypeScript types", "Removes HTTPS", "Compresses images"], 1, "Shared schemas prevent client and server rules from drifting apart."),
                    q("q4", "What should happen if req.json() contains unexpected extra fields?", ["Trust and insert them", "Strip or reject them via strict schema parsing", "Save them as cookies", "Log user passwords"], 1, "Schema parsing ensures only allowed, typed fields reach your service layer."),
                    q("q5", "When should input validation run in an API route?", ["After writing to PostgreSQL", "Before executing business logic or database writes", "Only in production", "Only on DELETE"], 1, "Always validate before mutating state."),
                  ],
                },
              ),
              buildLesson(
                "auth-and-sessions",
                "Authentication & Server-Side Sessions",
                3,
                {
                  whatItIs:
                    "Authentication proves who a user is (via email/password or OAuth), and a server-side session remembers that verified identity across subsequent HTTP requests.",
                  whyItExists:
                    "HTTP is stateless—every request arrives independently. Without sessions, a student would have to re-enter their password on every single page click and API call.",
                  analogy:
                    "Logging in is checking your ID at the front desk to receive a wristband; your session cookie is that wristband granting entry until it expires.",
                  howItIsUsed:
                    "When a user signs in, Better Auth creates a session row in PostgreSQL and sends an `HttpOnly`, `Secure` cookie to the browser. On each protected API call, `requireSession()` reads the cookie and resolves `session.user.id`.",
                  productionContext:
                    "Always mark session cookies `HttpOnly` so JavaScript cannot read them during an XSS attack, and never trust a `userId` sent in JSON or headers.",
                  codeExample: {
                    language: "typescript",
                    title: "Resolving caller identity on the server",
                    code: `const session = await requireSession();\n// Always use session.user.id — never body.userId`,
                  },
                  knowledgeCheck: [
                    q("q1", "Why should session cookies have the HttpOnly flag?", ["To shrink cookie size", "To block client-side JavaScript from reading the token", "To disable expiration", "To allow plain HTTP"], 1, "HttpOnly prevents XSS scripts from stealing session cookies via document.cookie."),
                    q("q2", "Where should a protected API resolve the current user's ID?", ["From req.body.userId", "From the server-verified session", "From URL query params", "From localStorage"], 1, "Only the server-verified session is tamper-proof."),
                    q("q3", "What HTTP status code fits an unauthenticated request?", ["200", "401", "404", "500"], 1, "401 Unauthorized indicates missing or invalid authentication."),
                    q("q4", "What does OAuth (Google/GitHub) do during sign-in?", ["Shares your database password", "Verifies identity via the provider and links it to your account", "Disables sessions", "Bypasses server checks"], 1, "OAuth delegates identity verification to a trusted provider."),
                    q("q5", "Why store sessions in PostgreSQL or an encrypted store?", ["To support revocation, expiration, and server validation", "To render CSS", "To replace React", "To speed up image uploads"], 0, "Server-tracked sessions can be expired or revoked immediately on sign-out."),
                  ],
                },
              ),
              buildLesson(
                "authorization-and-ownership",
                "Authorization & Object Ownership",
                4,
                {
                  whatItIs:
                    "Authorization checks whether an authenticated user is permitted to perform an action, and object ownership ensures a user can only access records that belong to them.",
                  whyItExists:
                    "Authentication alone only proves you are logged in—it does not stop User A from requesting `/api/projects/<user-b-project-id>` unless ownership is explicitly verified (IDOR prevention).",
                  analogy:
                    "A hotel keycard proves you are a checked-in guest (authentication), but it only opens your own room door (authorization & ownership).",
                  howItIsUsed:
                    "Every repository query for user-owned data (projects, conversations, attempts, profiles) includes `and(eq(table.id, id), eq(table.userId, session.user.id))`.",
                  productionContext:
                    "Never rely on hiding buttons in React for security. Enforce ownership on every GET, POST, PATCH, and DELETE endpoint, and write automated tests for both allowed and denied access.",
                  codeExample: {
                    language: "typescript",
                    title: "Ownership-scoped project lookup",
                    code: `const [project] = await db\n  .select()\n  .from(projects)\n  .where(and(eq(projects.id, projectId), eq(projects.userId, session.user.id)));`,
                  },
                  knowledgeCheck: [
                    q("q1", "What is an IDOR vulnerability?", ["An SQL syntax error", "Accessing another user's record by changing an ID without ownership checks", "A CSS layout bug", "A slow network call"], 1, "IDOR happens when an API forgets to check resource ownership."),
                    q("q2", "Is hiding an 'Edit' button in the UI enough to protect a record?", ["Yes", "No, the API must enforce ownership on the server", "Yes in TypeScript", "Only in dark mode"], 1, "Attackers can send requests directly to the API."),
                    q("q3", "How should repositories enforce ownership?", ["Filter by eq(table.userId, session.user.id) in every query", "Trust userId from the browser", "Check ownership only on DELETE", "Use CSS classes"], 0, "Every read and write must be scoped to the authenticated owner."),
                    q("q4", "What is the difference between 401 and 403?", ["No difference", "401 = not authenticated; 403 = authenticated but forbidden", "403 = not found", "401 = server error"], 1, "401 asks who you are; 403 denies permission."),
                    q("q5", "Why should admin routes check session.user.role on the server?", ["To prevent ordinary student accounts from calling internal tools", "To speed up font loading", "To enable cookies", "To skip validation"], 0, "Role-based access control must be enforced server-side."),
                  ],
                },
              ),
            ],
          },
        ],
      },
      {
        slug: "data-structures-and-algorithms",
        title: "Data Structures & Algorithms",
        description:
          "Master arrays, hash maps, trees, and graphs—each in its own focused lesson.",
        difficulty: "beginner",
        estimatedMinutes: 110,
        sortOrder: 2,
        modules: [
          {
            slug: "core-data-structures",
            title: "Core Data Structures",
            sortOrder: 1,
            lessons: [
              buildLesson(
                "arrays-contiguous-memory",
                "Arrays & Contiguous Memory",
                1,
                {
                  whatItIs:
                    "An array is an ordered collection of elements stored side-by-side in contiguous memory, allowing instant access to any element by its numeric index.",
                  whyItExists:
                    "When you need ordered items and fast sequential iteration, contiguous memory maximizes CPU cache locality and keeps index lookups O(1).",
                  analogy:
                    "An array is like numbered lockers in a straight hallway: if you know locker #42, you walk straight to it without checking lockers 1 through 41.",
                  howItIsUsed:
                    "Accessing `arr[i]` takes O(1) time. Appending to the end of a dynamic array is O(1) amortized, while inserting or removing from the middle takes O(n) because elements must shift.",
                  productionContext:
                    "Use arrays for ordered lists (like roadmap steps or quiz options), but avoid repeated linear scans (`arr.find()`) inside loops over large datasets.",
                  codeExample: {
                    language: "typescript",
                    title: "O(1) index access vs O(n) search",
                    code: `const items = ["foundation", "core", "checkpoint"];\nconst first = items[0]; // O(1)\nconst idx = items.indexOf("core"); // O(n)`,
                  },
                  knowledgeCheck: [
                    q("q1", "What is the time complexity of reading arr[i]?", ["O(1)", "O(log n)", "O(n)", "O(n^2)"], 0, "Contiguous memory lets the CPU compute the exact address in one step."),
                    q("q2", "Why does inserting at index 0 of an array take O(n) time?", ["Memory is fragmented", "All existing elements must shift one position right", "Arrays are unsorted", "CPU cache is disabled"], 1, "Shifting n elements takes linear time."),
                    q("q3", "Why are arrays fast to iterate sequentially?", ["High CPU cache locality", "They use hash functions", "They are stored in PostgreSQL", "They have no length"], 0, "Adjacent memory addresses load together into CPU cache lines."),
                    q("q4", "What is the amortized cost of pushing to the end of a dynamic array?", ["O(1)", "O(n^2)", "O(n log n)", "O(2^n)"], 0, "Occasional capacity doubling averages out to O(1) per push."),
                    q("q5", "When is an array NOT the best choice?", ["Ordered UI lists", "Frequent O(1) lookups by arbitrary string key", "Stack (LIFO) at the tail", "Fixed-size buffers"], 1, "Searching an unsorted array by key takes O(n); a hash map gives O(1)."),
                  ],
                },
              ),
              buildLesson(
                "hash-maps-collisions",
                "Hash Maps & Collision Handling",
                2,
                {
                  whatItIs:
                    "A hash map stores key-value pairs by running each key through a hash function to compute a bucket index, enabling O(1) average lookups, inserts, and deletes.",
                  whyItExists:
                    "Scanning an array for a matching ID or slug takes O(n) time. Hash maps eliminate linear scans when joining or looking up records by key.",
                  analogy:
                    "Instead of reading every book title on a shelf, a hash map uses a formula to tell you the exact shelf number where the book belongs.",
                  howItIsUsed:
                    "When two keys hash to the same bucket (a collision), the map resolves it via separate chaining (a list in that bucket) or open addressing. When the load factor grows too high, it resizes and rehashes.",
                  productionContext:
                    "In backend services, pre-indexing a list into a `new Map()` turns O(n * m) nested loops into O(n + m) linear work.",
                  codeExample: {
                    language: "typescript",
                    title: "Indexing roles by slug with Map",
                    code: `const roleBySlug = new Map(roles.map((r) => [r.slug, r]));\nconst role = roleBySlug.get("backend-systems-engineer"); // O(1) avg`,
                  },
                  knowledgeCheck: [
                    q("q1", "What is the average lookup complexity of a hash map?", ["O(1)", "O(log n)", "O(n)", "O(n^2)"], 0, "Hashing maps keys directly to buckets in O(1) expected time."),
                    q("q2", "What is a hash collision?", ["Two keys mapping to the same bucket index", "Running out of disk space", "Sorting an array", "Deleting a null key"], 0, "Different keys can produce the same bucket index modulo table size."),
                    q("q3", "Why do hash maps resize when the load factor gets high?", ["To keep collisions low and preserve O(1) average speed", "To sort keys", "To encrypt values", "To remove duplicates"], 0, "High load factors cause long collision chains."),
                    q("q4", "What is the classic tradeoff of a hash map?", ["Higher memory usage for faster lookup speed", "Slower CPU for less RAM", "Loss of key uniqueness", "No iteration"], 0, "Extra bucket space buys O(1) lookups."),
                    q("q5", "How does Map help when joining two lists in JavaScript/TypeScript?", ["Reduces O(n*m) nested find() loops to O(n+m)", "Sorts both lists automatically", "Persists data to disk", "Compresses strings"], 0, "Pre-indexing one list makes every lookup constant time."),
                  ],
                },
              ),
              buildLesson(
                "trees-hierarchical-data",
                "Trees & Hierarchical Data",
                3,
                {
                  whatItIs:
                    "A tree is a connected, acyclic hierarchical data structure made of nodes, starting from a single root node with parent-child edges.",
                  whyItExists:
                    "Many real domains are naturally hierarchical—such as Tracks -> Courses -> Modules -> Lessons, file systems, and the browser DOM.",
                  analogy:
                    "A tree is like a company org chart or a folder directory: one root at the top branching down into sub-departments with no circular loops.",
                  howItIsUsed:
                    "Trees are traversed recursively or with queues/stacks (pre-order, in-order, post-order, or level-order). Binary Search Trees (BSTs) keep left < root < right for O(log n) balanced search.",
                  productionContext:
                    "In Project Hub file trees and curriculum catalogs, tree structures make nested rendering and breadcrumb navigation clean and predictable.",
                  codeExample: {
                    language: "typescript",
                    title: "Recursive tree node count",
                    code: `interface TreeNode { name: string; children: TreeNode[]; }\n\nfunction countNodes(node: TreeNode): number {\n  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "Can a valid tree contain a cycle?", ["Yes", "No, trees are acyclic by definition", "Only at the root", "Only in binary trees"], 1, "Adding an edge that creates a cycle turns a tree into a general graph."),
                    q("q2", "How many edges does a tree with N nodes have?", ["N", "N - 1", "N + 1", "2N"], 1, "Every non-root node has exactly one parent edge, giving N - 1 edges."),
                    q("q3", "Which real-world structure is a tree?", ["A curriculum Track -> Course -> Module -> Lesson hierarchy", "A two-way road network with roundabouts", "An unordered set", "A hash bucket"], 0, "Hierarchies without cycles are trees."),
                    q("q4", "What is a leaf node?", ["The root node", "A node with zero children", "A node with two parents", "A deleted node"], 1, "Leaves sit at the bottom of the tree with no outgoing child edges."),
                    q("q5", "What is the time complexity of searching a balanced Binary Search Tree?", ["O(1)", "O(log n)", "O(n)", "O(n^2)"], 1, "Each comparison halves the remaining search space."),
                  ],
                },
              ),
              buildLesson(
                "graphs-bfs-dfs",
                "Graphs, BFS & DFS",
                4,
                {
                  whatItIs:
                    "A graph models relationships (edges) between entities (vertices), and BFS (Breadth-First Search) and DFS (Depth-First Search) are the two standard algorithms to explore it.",
                  whyItExists:
                    "Dependencies, roadmaps, social networks, and service architectures often have multiple paths or cycles that a simple tree cannot represent.",
                  analogy:
                    "BFS is like ripples spreading outward in water ring by ring; DFS is like walking down one corridor until you hit a wall before backtracking.",
                  howItIsUsed:
                    "BFS uses a FIFO queue to visit nodes level by level (finding shortest unweighted paths). DFS uses a stack or recursion to go deep first (detecting cycles and computing topological order in DAGs).",
                  productionContext:
                    "Always track a `visited` Set in graphs so cycles never cause infinite loops. Both BFS and DFS run in O(V + E) time on adjacency lists.",
                  codeExample: {
                    language: "typescript",
                    title: "BFS traversal with visited Set",
                    code: `const visited = new Set([start]);\nconst queue = [start];\nwhile (queue.length > 0) {\n  const cur = queue.shift()!;\n  for (const nxt of adj.get(cur) ?? []) {\n    if (!visited.has(nxt)) { visited.add(nxt); queue.push(nxt); }\n  }\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "Which data structure powers Breadth-First Search (BFS)?", ["FIFO Queue", "LIFO Stack", "Binary Heap", "Sorted Array"], 0, "A queue explores neighbors in discovery order, level by level."),
                    q("q2", "Why must graph traversals maintain a visited Set?", ["To sort vertices", "To prevent infinite loops on cycles", "To double memory", "To convert edges to strings"], 1, "Graphs can contain cycles; visited tracking stops repeat visits."),
                    q("q3", "Which algorithm finds the shortest path in an unweighted graph?", ["DFS", "BFS", "Random walk", "Post-order"], 1, "BFS visits all nodes at distance d before any node at distance d+1."),
                    q("q4", "What is DFS especially useful for?", ["Detecting cycles and topological sorting", "Computing exact unweighted shortest paths", "Hashing passwords", "Rendering CSS"], 0, "DFS tracks recursion paths cleanly for cycle detection and DAG ordering."),
                    q("q5", "What is the time complexity of BFS/DFS on an adjacency list?", ["O(V + E)", "O(V * E)", "O(1)", "O(V^2)"], 0, "Each vertex and edge is processed a constant number of times."),
                  ],
                },
              ),
            ],
          },
        ],
      },
      {
        slug: "relational-databases-postgresql",
        title: "Relational Databases & PostgreSQL",
        description:
          "Master normalization, constraints, B-tree indexes, and ACID transactions—each as its own focused lesson.",
        difficulty: "intermediate",
        estimatedMinutes: 105,
        sortOrder: 3,
        modules: [
          {
            slug: "schema-and-queries",
            title: "Schema Design & Query Execution",
            sortOrder: 1,
            lessons: [
              buildLesson(
                "database-normalization",
                "Database Normalization",
                1,
                {
                  whatItIs:
                    "Database normalization is the practice of organizing relational tables so each fact is stored once in its authoritative table, eliminating redundant copies.",
                  whyItExists:
                    "Storing the same data in two places causes update anomalies where one copy changes and the other becomes wrong (like storing both `date_of_birth` and `age`).",
                  analogy:
                    "Normalization is keeping one master contact card and linking to it, rather than scribbling the same phone number on ten sticky notes.",
                  howItIsUsed:
                    "Split repeating groups into child tables (1NF), remove partial dependencies (2NF), and remove transitive/derived duplicates (3NF)—for example, storing `date_of_birth` in `profiles` and deriving `age` on read.",
                  productionContext:
                    "Normalize by default for correctness; only denormalize intentionally (e.g., daily quota counters) when measured query performance requires it.",
                  codeExample: {
                    language: "typescript",
                    title: "Deriving age from dateOfBirth instead of storing both",
                    code: `const age = calculateAgeFromDob(profile.dateOfBirth);`,
                  },
                  knowledgeCheck: [
                    q("q1", "What problem does normalization primarily prevent?", ["Slow CSS", "Data redundancy and update anomalies", "Missing HTTPS", "Long URLs"], 1, "Storing each fact once prevents conflicting copies."),
                    q("q2", "Why does CampusGrow store dateOfBirth and compute age instead of storing both?", ["PostgreSQL cannot store integers", "Stored age goes stale and can conflict with dateOfBirth", "Dates are encrypted", "Age is not a number"], 1, "Deriving age from the source of truth keeps it always accurate."),
                    q("q3", "Where should a student's verified email live in a normalized auth schema?", ["Duplicated in 5 tables", "Once on the users table, referenced by foreign key", "In localStorage", "In CSS"], 1, "Referencing users.id avoids stale email copies."),
                    q("q4", "When might an engineer intentionally denormalize a value?", ["Always by default", "For measured read-heavy counters/caches with clear update rules", "To avoid primary keys", "Never"], 1, "Controlled denormalization is a deliberate performance optimization."),
                    q("q5", "What does 1st Normal Form (1NF) require?", ["Atomic column values with no repeating comma-separated groups", "No foreign keys", "Only JSON columns", "Zero indexes"], 0, "Each cell should hold a single atomic value."),
                  ],
                },
              ),
              buildLesson(
                "foreign-keys-constraints",
                "Foreign Keys & Constraints",
                2,
                {
                  whatItIs:
                    "Foreign keys and CHECK/UNIQUE constraints are rules enforced directly by PostgreSQL to guarantee that invalid or orphaned data can never be committed.",
                  whyItExists:
                    "Application bugs or concurrent requests can send bad values. Database constraints act as the final safety net that protects data integrity.",
                  analogy:
                    "Constraints are physical guardrails on a bridge—even if a driver slips, the structure prevents a fall.",
                  howItIsUsed:
                    "Use `REFERENCES` with `ON DELETE CASCADE` for owned child rows or `ON DELETE RESTRICT` to protect historical records, `CHECK` for valid ranges/enums, and partial unique indexes for conditional uniqueness.",
                  productionContext:
                    "All schema changes must go through ordered, version-controlled migrations—never edit production tables manually.",
                  codeExample: {
                    language: "sql",
                    title: "Partial unique index for one active role per user",
                    code: `CREATE UNIQUE INDEX user_role_selections_active_uidx\n  ON user_role_selections (user_id)\n  WHERE is_active = true;`,
                  },
                  knowledgeCheck: [
                    q("q1", "What does ON DELETE RESTRICT do on a foreign key?", ["Deletes all child rows", "Blocks deleting the parent while child rows reference it", "Drops the column", "Sets ID to 0"], 1, "RESTRICT protects historical records from accidental deletion."),
                    q("q2", "What does a CHECK constraint enforce?", ["Valid value ranges or allowed enum strings on a column", "TLS encryption", "React rendering", "Password hashing"], 0, "CHECK rejects out-of-range or invalid states at write time."),
                    q("q3", "What is a partial unique index?", ["An index that enforces uniqueness only when a WHERE condition holds", "A broken index", "A primary key without values", "A backup file"], 0, "It allows historical inactive rows while keeping one active row per user."),
                    q("q4", "Why use version-controlled migrations instead of manual DB edits?", ["Repeatable, reviewable schema history across dev, staging, and prod", "To bypass constraints", "To delete backups", "To skip testing"], 0, "Migrations prevent environment drift."),
                    q("q5", "What happens when a foreign key references a non-existent parent ID?", ["PostgreSQL rejects the insert/update", "It creates a blank parent", "It ignores the column", "It restarts the server"], 0, "Referential integrity blocks orphaned rows."),
                  ],
                },
              ),
              buildLesson(
                "btree-indexes-query-plans",
                "B-Tree Indexes & Query Plans",
                3,
                {
                  whatItIs:
                    "A B-tree index is a balanced tree data structure maintained by PostgreSQL that lets queries find and sort matching rows in O(log n) time instead of scanning the entire table.",
                  whyItExists:
                    "As tables grow to thousands or millions of rows, sequential scans become slow and CPU-heavy. Indexes keep lookups fast as data scales.",
                  analogy:
                    "A B-tree index is like the alphabetical index at the back of a textbook—you jump straight to page 312 instead of reading pages 1 to 311.",
                  howItIsUsed:
                    "Create indexes tailored to your real queries—such as `(user_id, updated_at)` for owner-scoped feeds—and inspect how PostgreSQL executes them using `EXPLAIN ANALYZE`.",
                  productionContext:
                    "Avoid adding indexes to every column on high-write tables, because every `INSERT`, `UPDATE`, and `DELETE` must also update all indexes on that table.",
                  codeExample: {
                    language: "sql",
                    title: "Inspecting a query plan in PostgreSQL",
                    code: `EXPLAIN ANALYZE\nSELECT * FROM projects\nWHERE user_id = 'u_123'\nORDER BY updated_at DESC\nLIMIT 20;`,
                  },
                  knowledgeCheck: [
                    q("q1", "What is the default index type in PostgreSQL?", ["B-tree", "Linked list", "CSV", "Trie"], 0, "B-tree handles equality, range, and ORDER BY queries."),
                    q("q2", "Why shouldn't you index every column on a write-heavy table?", ["Every write must update all indexes, slowing inserts/updates", "Postgres allows only 2 indexes", "Indexes delete data", "Queries return duplicates"], 0, "Indexes speed up reads at the cost of extra write work and storage."),
                    q("q3", "Which command shows whether Postgres used an Index Scan or Seq Scan?", ["EXPLAIN ANALYZE", "SHOW TABLES", "VACUUM", "GRANT ALL"], 0, "EXPLAIN ANALYZE runs the query and prints the actual execution plan."),
                    q("q4", "What query does a composite index on (user_id, updated_at) optimize?", ["Filtering by user_id and sorting by updated_at", "Searching by description text", "Counting total users", "Updating passwords"], 0, "Column order matches equality filter first, sort column second."),
                    q("q5", "When might PostgreSQL prefer a Sequential Scan even if an index exists?", ["When the table is very small or most rows match the filter", "Never", "Only in dark mode", "Only on Mondays"], 0, "Scanning a tiny table in one read is faster than jumping through an index."),
                  ],
                },
              ),
              buildLesson(
                "acid-transactions",
                "ACID Transactions",
                4,
                {
                  whatItIs:
                    "A transaction groups multiple SQL statements into a single atomic unit that obeys ACID: Atomicity, Consistency, Isolation, and Durability.",
                  whyItExists:
                    "Multi-step operations (like deactivating an old role and inserting a new role, or saving an assessment attempt and its answers) must never succeed halfway if an error occurs.",
                  analogy:
                    "A transaction is like a bank transfer: debiting Account A and crediting Account B must either both succeed or both cancel—money must never vanish in between.",
                  howItIsUsed:
                    "Wrap multi-step writes in `await db.transaction(async (tx) => { ... })`. If any statement throws, PostgreSQL rolls back every change made inside that transaction.",
                  productionContext:
                    "Keep transactions short and free of slow external HTTP/AI calls so you don't hold database locks while waiting on third-party APIs.",
                  codeExample: {
                    language: "typescript",
                    title: "Atomic multi-step write with Drizzle",
                    code: `await db.transaction(async (tx) => {\n  await tx.update(userRoleSelections).set({ isActive: false }).where(eq(userRoleSelections.userId, userId));\n  await tx.insert(userRoleSelections).values({ userId, roleId, isActive: true, selectionSource: "direct" });\n});`,
                  },
                  knowledgeCheck: [
                    q("q1", "What does Atomicity mean in ACID?", ["All steps commit together or all roll back together", "Data is compressed", "Queries run without indexes", "Tables are read-only"], 0, "Atomicity prevents half-finished database state."),
                    q("q2", "Why should you avoid calling external AI APIs inside an open DB transaction?", ["External network latency holds locks and exhausts DB connections", "Node forbids fetch inside functions", "SQL syntax changes", "It deletes rows"], 0, "Keep transactions fast and local to database operations."),
                    q("q3", "What happens if an error is thrown inside db.transaction()?", ["PostgreSQL rolls back all writes in that transaction", "Partial writes remain", "The database shuts down", "Cookies are cleared"], 0, "Automatic rollback preserves consistency."),
                    q("q4", "What does Durability guarantee?", ["Committed data survives crashes and restarts", "Queries are always O(1)", "Passwords are plain text", "Indexes are optional"], 0, "Committed transactions are persisted to durable storage (WAL)."),
                    q("q5", "Which operation best needs a transaction?", ["Reading a static page", "Creating an assessment attempt and inserting all its answer rows", "Toggling CSS theme", "Logging to stdout"], 1, "Attempt metadata and answers should commit atomically."),
                  ],
                },
              ),
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "applied-engineering",
    title: "Full-Stack, Cloud & AI Engineering",
    description:
      "Focused lessons on Next.js Server/Client Components and isolated cloud execution.",
    sortOrder: 2,
    courses: [
      {
        slug: "modern-react-nextjs",
        title: "Modern React & Next.js Architecture",
        description:
          "Understand Server Components and Client Components as separate, clear concepts.",
        difficulty: "intermediate",
        estimatedMinutes: 60,
        sortOrder: 1,
        modules: [
          {
            slug: "component-boundaries",
            title: "Server & Client Boundaries",
            sortOrder: 1,
            lessons: [
              buildLesson(
                "react-server-components",
                "React Server Components",
                1,
                {
                  whatItIs:
                    "React Server Components (RSC) are components that render exclusively on the server and send rendered UI to the browser without shipping their component JavaScript.",
                  whyItExists:
                    "Traditional single-page apps ship large JavaScript bundles and fetch data in slow client waterfalls. Server Components cut bundle size and keep data access close to the database.",
                  analogy:
                    "A Server Component is like a printed book shipped ready to read—the reader doesn't need to download the printing press to view the pages.",
                  howItIsUsed:
                    "In Next.js App Router, every file under `app/` is a Server Component by default. Use them for layouts, static marketing sections, and initial server-side data loading.",
                  productionContext:
                    "Never use browser-only APIs (`window`, `localStorage`, `useState`) inside a Server Component.",
                  codeExample: {
                    language: "tsx",
                    title: "Default Server Component page",
                    code: `export default function HealthBanner() {\n  return <p>Rendered on the server with zero client JS.</p>;\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "What is the default component type in Next.js App Router?", ["Server Component", "Client Component", "Web Worker", "Service Worker"], 0, "Components are Server Components unless marked 'use client'."),
                    q("q2", "Do Server Components add their own code to the browser JS bundle?", ["Yes always", "No, they render on the server", "Only in dark mode", "Only on mobile"], 1, "Zero client JS is shipped for pure Server Components."),
                    q("q3", "Can a Server Component call useState?", ["Yes", "No, useState requires a Client Component", "Only in layouts", "Only with Zod"], 1, "Interactive React state hooks run in the browser."),
                    q("q4", "Can Server Components safely read server environment variables?", ["Yes", "No", "Only NEXT_PUBLIC_", "Never"], 0, "Server Components execute only on the server."),
                    q("q5", "Where should Server Components be used?", ["For layouts, static UI, and server data access", "For canvas drawing", "For keystroke listeners", "For localStorage reads"], 0, "Keep non-interactive UI on the server."),
                  ],
                },
              ),
              buildLesson(
                "react-client-components",
                "React Client Components",
                2,
                {
                  whatItIs:
                    "React Client Components (marked with `'use client'`) are interactive components that hydrate and run in the browser to handle clicks, form input, and local UI state.",
                  whyItExists:
                    "Users need responsive controls—theme toggles, quiz radio buttons, code editors, and dynamic forms—that react immediately to browser events.",
                  analogy:
                    "If Server Components are the printed pages, Client Components are the interactive buttons and dials embedded where user input is needed.",
                  howItIsUsed:
                    "Place `'use client'` at the top of interactive leaf components, keep them small, and communicate with the backend through validated API routes.",
                  productionContext:
                    "Never import database clients, private keys, or server-only adapters into a `'use client'` file.",
                  codeExample: {
                    language: "tsx",
                    title: "Interactive Client Component with useState",
                    code: `"use client";\nimport { useState } from "react";\n\nexport function LikeButton() {\n  const [liked, setLiked] = useState(false);\n  return <button onClick={() => setLiked((v) => !v)}>{liked ? "Liked" : "Like"}</button>;\n}`,
                  },
                  knowledgeCheck: [
                    q("q1", "What directive marks a file as a Client Component?", ["'use server'", "'use client'", "'use browser'", "'use strict'"], 1, "'use client' marks the client boundary."),
                    q("q2", "Why should you keep 'use client' boundaries small?", ["To minimize client JavaScript bundle size", "To disable CSS", "To skip TypeScript", "To remove APIs"], 0, "Smaller client boundaries mean faster page loads."),
                    q("q3", "Can a Client Component safely import database passwords?", ["Yes", "No, browser bundles are public to users", "Only in development", "Only in hooks"], 1, "All secrets must stay on the server."),
                    q("q4", "Which feature requires a Client Component?", ["useState / onClick handlers", "Static HTML headings", "Server env checks", "Drizzle schema files"], 0, "Hooks and DOM events require Client Components."),
                    q("q5", "How should Client Components persist data?", ["By calling validated server APIs or server actions", "By connecting directly to Postgres", "By trusting localStorage as auth", "By editing .env"], 0, "All persistence goes through authenticated server endpoints."),
                  ],
                },
              ),
            ],
          },
        ],
      },
      {
        slug: "isolated-cloud-execution",
        title: "Isolated Code Execution",
        description:
          "Understand how platforms safely run untrusted student and AI-generated code.",
        difficulty: "advanced",
        estimatedMinutes: 45,
        sortOrder: 2,
        modules: [
          {
            slug: "sandbox-isolation",
            title: "Sandboxing & Resource Limits",
            sortOrder: 1,
            lessons: [
              buildLesson(
                "isolated-execution-sandboxes",
                "Isolated Code Execution Sandboxes",
                1,
                {
                  whatItIs:
                    "An isolated execution sandbox is a separate, resource-limited environment (such as a Firecracker microVM or hardened container) where untrusted code runs safely away from the web server.",
                  whyItExists:
                    "Running student or AI-generated code inside your Next.js server process exposes secrets (DATABASE_URL, API keys) and lets infinite loops crash the platform for everyone.",
                  analogy:
                    "Chemistry experiments are performed inside a sealed fume hood—never on the kitchen counter next to everyone's food.",
                  howItIsUsed:
                    "The backend authenticates the user, enforces rate limits, dispatches the code to `server/execution/adapter.ts` (e.g., E2B) with CPU/RAM/timeout/network caps, and returns the real stdout, stderr, and exit code.",
                  productionContext:
                    "Never mark a project as `build_passed` or `tests_passed` just because files were generated—only update that status after the sandbox command actually exits with code 0.",
                  codeExample: {
                    language: "text",
                    title: "Truthful Project Hub verification states",
                    code: `draft -> queued -> generating -> generated -> installing -> build_passed -> tests_passed -> running`,
                  },
                  knowledgeCheck: [
                    q("q1", "Why must student code never execute inside the Next.js web process?", ["It can read server secrets or crash the server", "Node cannot run JS", "Tailwind stops working", "Postgres forbids it"], 0, "Process isolation protects host secrets and uptime."),
                    q("q2", "When can a project be marked tests_passed?", ["After AI generates files", "Only after tests actually run in the sandbox and exit 0", "On project creation", "Before install"], 1, "Only real execution proves tests pass."),
                    q("q3", "Which limits must a sandbox enforce?", ["CPU, memory, timeout, filesystem, and network limits", "Font size", "Unlimited root access", "None"], 0, "Bounds prevent infinite loops and abuse."),
                    q("q4", "What happens if E2B_API_KEY is missing in CampusGrow?", ["Fake success output", "Honest 503 PROVIDER_UNAVAILABLE error", "Runs eval() locally", "Crashes server"], 1, "Truthful status never fakes execution."),
                    q("q5", "Why rate-limit execution endpoints?", ["To prevent abuse and resource exhaustion", "To disable dark mode", "To hide logs", "To skip auth"], 0, "Sandboxes are costly compute resources."),
                  ],
                },
              ),
            ],
          },
        ],
      },
    ],
  },
];

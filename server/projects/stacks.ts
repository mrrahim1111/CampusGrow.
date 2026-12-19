export type StackCategory =
  | "frontend"
  | "mobile"
  | "backend"
  | "languages"
  | "databases"
  | "ai_ml"
  | "desktop"
  | "game"
  | "devops";

export type RuntimeCapabilityKind =
  | "sandbox_direct"
  | "static_browser_preview"
  | "runner_required";

export interface StackTechnology {
  id: string;
  label: string;
  category: StackCategory;
  executionRuntime: "node22" | "python312" | "custom";
  capability: RuntimeCapabilityKind;
  notes: string;
}

export const STACK_CATALOG: readonly StackTechnology[] = [
  // Frontend
  { id: "react", label: "React", category: "frontend", executionRuntime: "node22", capability: "sandbox_direct", notes: "Node.js build & browser UI components" },
  { id: "nextjs", label: "Next.js", category: "frontend", executionRuntime: "node22", capability: "runner_required", notes: "Full-stack React framework (requires container runner for full SSR dev server)" },
  { id: "angular", label: "Angular", category: "frontend", executionRuntime: "node22", capability: "runner_required", notes: "TypeScript SPA framework (requires Angular CLI runner)" },
  { id: "vue", label: "Vue", category: "frontend", executionRuntime: "node22", capability: "runner_required", notes: "Progressive UI framework" },
  { id: "svelte", label: "Svelte", category: "frontend", executionRuntime: "node22", capability: "runner_required", notes: "Compiler-first UI framework" },
  { id: "html", label: "HTML", category: "frontend", executionRuntime: "node22", capability: "static_browser_preview", notes: "Instant in-app static web preview" },
  { id: "css", label: "CSS", category: "frontend", executionRuntime: "node22", capability: "static_browser_preview", notes: "Instant in-app stylesheet preview" },
  { id: "javascript", label: "JavaScript", category: "frontend", executionRuntime: "node22", capability: "sandbox_direct", notes: "Runs directly in Node 22 sandbox & browser preview" },
  { id: "typescript", label: "TypeScript", category: "frontend", executionRuntime: "node22", capability: "sandbox_direct", notes: "Typed JS scaffold & Node runner" },

  // Mobile
  { id: "flutter", label: "Flutter", category: "mobile", executionRuntime: "custom", capability: "runner_required", notes: "Cross-platform mobile (requires Flutter SDK runner container)" },
  { id: "react-native", label: "React Native", category: "mobile", executionRuntime: "node22", capability: "runner_required", notes: "Mobile JS/TS (requires Metro/Android SDK runner)" },
  { id: "kotlin", label: "Kotlin", category: "mobile", executionRuntime: "custom", capability: "runner_required", notes: "Android JVM/Native (requires Gradle & JDK runner)" },
  { id: "swift", label: "Swift", category: "mobile", executionRuntime: "custom", capability: "runner_required", notes: "iOS/macOS (requires Xcode/Swift toolchain runner)" },

  // Backend
  { id: "nodejs", label: "Node.js", category: "backend", executionRuntime: "node22", capability: "sandbox_direct", notes: "Node 22 sandbox execution supported" },
  { id: "express", label: "Express", category: "backend", executionRuntime: "node22", capability: "sandbox_direct", notes: "Node.js REST APIs" },
  { id: "django", label: "Django", category: "backend", executionRuntime: "python312", capability: "runner_required", notes: "Python web framework (requires pip deps in runner)" },
  { id: "fastapi", label: "FastAPI", category: "backend", executionRuntime: "python312", capability: "runner_required", notes: "Async Python APIs (requires pip deps in runner)" },
  { id: "flask", label: "Flask", category: "backend", executionRuntime: "python312", capability: "runner_required", notes: "Lightweight Python APIs" },
  { id: "spring-boot", label: "Spring Boot", category: "backend", executionRuntime: "custom", capability: "runner_required", notes: "Java backend (requires JDK & Maven/Gradle runner)" },
  { id: "laravel", label: "Laravel", category: "backend", executionRuntime: "custom", capability: "runner_required", notes: "PHP backend (requires PHP + Composer runner)" },
  { id: "go-backend", label: "Go", category: "backend", executionRuntime: "custom", capability: "runner_required", notes: "Go HTTP services (requires Go toolchain runner)" },

  // Languages
  { id: "lang-js", label: "JavaScript", category: "languages", executionRuntime: "node22", capability: "sandbox_direct", notes: "Node 22 runtime" },
  { id: "lang-ts", label: "TypeScript", category: "languages", executionRuntime: "node22", capability: "sandbox_direct", notes: "TypeScript syntax" },
  { id: "python", label: "Python", category: "languages", executionRuntime: "python312", capability: "sandbox_direct", notes: "Python 3.12 sandbox execution supported" },
  { id: "java", label: "Java", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires JDK runner" },
  { id: "c", label: "C", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires GCC/Clang runner" },
  { id: "cpp", label: "C++", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires G++/Clang runner" },
  { id: "csharp", label: "C#", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires .NET SDK runner" },
  { id: "go", label: "Go", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires Go SDK runner" },
  { id: "rust", label: "Rust", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires Cargo/rustc runner" },
  { id: "php", label: "PHP", category: "languages", executionRuntime: "custom", capability: "runner_required", notes: "Requires PHP CLI runner" },

  // Databases
  { id: "postgresql", label: "PostgreSQL", category: "databases", executionRuntime: "custom", capability: "runner_required", notes: "Relational SQL migrations & schemas" },
  { id: "mysql", label: "MySQL", category: "databases", executionRuntime: "custom", capability: "runner_required", notes: "Relational SQL" },
  { id: "mongodb", label: "MongoDB", category: "databases", executionRuntime: "custom", capability: "runner_required", notes: "Document database" },
  { id: "sqlite", label: "SQLite", category: "databases", executionRuntime: "python312", capability: "sandbox_direct", notes: "Embedded SQL via Python sqlite3" },
  { id: "firebase", label: "Firebase", category: "databases", executionRuntime: "node22", capability: "runner_required", notes: "Client/Admin SDK scaffolding" },
  { id: "supabase", label: "Supabase", category: "databases", executionRuntime: "node22", capability: "runner_required", notes: "Postgres + Auth + Storage SDKs" },
  { id: "redis", label: "Redis", category: "databases", executionRuntime: "custom", capability: "runner_required", notes: "In-memory cache & queues" },

  // AI & ML
  { id: "pytorch", label: "PyTorch", category: "ai_ml", executionRuntime: "python312", capability: "runner_required", notes: "Deep learning (requires GPU/pip runner)" },
  { id: "tensorflow", label: "TensorFlow", category: "ai_ml", executionRuntime: "python312", capability: "runner_required", notes: "ML models (requires pip runner)" },
  { id: "scikit-learn", label: "Scikit-learn", category: "ai_ml", executionRuntime: "python312", capability: "runner_required", notes: "Classical ML" },
  { id: "huggingface", label: "Hugging Face", category: "ai_ml", executionRuntime: "python312", capability: "runner_required", notes: "Transformers & open weights" },
  { id: "langchain", label: "LangChain", category: "ai_ml", executionRuntime: "python312", capability: "runner_required", notes: "Agentic pipelines" },

  // Desktop
  { id: "electron", label: "Electron", category: "desktop", executionRuntime: "node22", capability: "runner_required", notes: "Desktop JS/TS apps" },
  { id: "tauri", label: "Tauri", category: "desktop", executionRuntime: "custom", capability: "runner_required", notes: "Rust + Web desktop apps" },
  { id: "dotnet", label: ".NET", category: "desktop", executionRuntime: "custom", capability: "runner_required", notes: "Cross-platform .NET" },

  // Game Dev
  { id: "unity", label: "Unity", category: "game", executionRuntime: "custom", capability: "runner_required", notes: "C# Unity scripts & architecture" },
  { id: "unreal", label: "Unreal Engine", category: "game", executionRuntime: "custom", capability: "runner_required", notes: "C++ Unreal project planning" },
  { id: "godot", label: "Godot", category: "game", executionRuntime: "custom", capability: "runner_required", notes: "GDScript / C# game architecture" },

  // DevOps
  { id: "docker", label: "Docker", category: "devops", executionRuntime: "custom", capability: "runner_required", notes: "Containerfile & Compose definitions" },
  { id: "kubernetes", label: "Kubernetes", category: "devops", executionRuntime: "custom", capability: "runner_required", notes: "Deployment manifests" },
  { id: "cicd", label: "CI/CD", category: "devops", executionRuntime: "custom", capability: "runner_required", notes: "Automated build & test pipelines" },
  { id: "github-actions", label: "GitHub Actions", category: "devops", executionRuntime: "custom", capability: "runner_required", notes: "Workflow YAML automation" },
] as const;

export function getStackByCategory() {
  const grouped: Record<StackCategory, StackTechnology[]> = {
    frontend: [],
    mobile: [],
    backend: [],
    languages: [],
    databases: [],
    ai_ml: [],
    desktop: [],
    game: [],
    devops: [],
  };
  for (const tech of STACK_CATALOG) {
    grouped[tech.category].push(tech);
  }
  return grouped;
}

export function inferExecutionRuntime(input: {
  languages?: string[];
  frameworks?: string[];
  explicitRuntime?: string;
}): "node22" | "python312" {
  if (input.explicitRuntime === "python312") return "python312";
  if (input.explicitRuntime === "node22") return "node22";

  const combined = [
    ...(input.languages ?? []),
    ...(input.frameworks ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    /python|django|fastapi|flask|pytorch|tensorflow|scikit|langchain/.test(
      combined,
    )
  ) {
    return "python312";
  }
  return "node22";
}

export function buildStackStarterFiles(params: {
  title: string;
  description: string;
  runtime: "node22" | "python312";
  frameworks?: string[];
  languages?: string[];
}): Array<{ path: string; content: string }> {
  const slug =
    params.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
    "campusgrow-app";
  const fwLower = (params.frameworks ?? []).join(" ").toLowerCase();
  const langLower = (params.languages ?? []).join(" ").toLowerCase();

  const readme = `# ${params.title}

${params.description || "Built inside CampusGrow Project Hub."}

## Selected Stack
- Runtime: \`${params.runtime}\`
- Languages: ${(params.languages ?? []).join(", ") || (params.runtime === "python312" ? "Python" : "JavaScript")}
- Frameworks: ${(params.frameworks ?? []).join(", ") || "Starter Scaffold"}
`;

  if (fwLower.includes("html") && !fwLower.includes("next")) {
    return [
      { path: "README.md", content: readme },
      {
        path: "index.html",
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${params.title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="app-shell">
    <span class="badge">CampusGrow Project Hub</span>
    <h1>${params.title}</h1>
    <p>${params.description || "Interactive web application ready for customization."}</p>
    <button id="actionBtn" type="button">Test Action</button>
    <p id="status" class="status"></p>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
      },
      {
        path: "styles.css",
        content: `body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #F7FBF8;
  color: #111C16;
  margin: 0;
  padding: 24px;
}
.app-shell {
  max-width: 440px;
  margin: 0 auto;
  background: #FFFFFF;
  border: 1px solid #D3E0D7;
  border-radius: 20px;
  padding: 24px;
}
.badge {
  display: inline-block;
  background: #D1FAE5;
  color: #006C49;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
}
button {
  background: #006C49;
  color: #fff;
  border: 0;
  border-radius: 999px;
  padding: 10px 18px;
  font-weight: 600;
  cursor: pointer;
}
.status {
  margin-top: 12px;
  font-size: 14px;
  color: #006E2D;
}`,
      },
      {
        path: "app.js",
        content: `document.getElementById("actionBtn")?.addEventListener("click", () => {
  const el = document.getElementById("status");
  if (el) el.textContent = "Action verified at " + new Date().toLocaleTimeString();
});`,
      },
    ];
  }

  if (params.runtime === "python312" || langLower.includes("python")) {
    return [
      { path: "README.md", content: readme },
      {
        path: "requirements.txt",
        content: fwLower.includes("fastapi")
          ? "fastapi>=0.115.0\nuvicorn>=0.32.0\npytest>=8.0.0\n"
          : fwLower.includes("flask")
            ? "flask>=3.0.0\npytest>=8.0.0\n"
            : "pytest>=8.0.0\n",
      },
      {
        path: "main.py",
        content: `def app_status() -> dict[str, str]:
    return {"app": "${params.title}", "status": "ok"}

if __name__ == "__main__":
    print(app_status())
`,
      },
      {
        path: "test_main.py",
        content: `from main import app_status

def test_app_status():
    res = app_status()
    assert res["status"] == "ok"
`,
      },
    ];
  }

  return [
    { path: "README.md", content: readme },
    {
      path: "src/index.js",
      content: `export function appInfo() {
  return { name: "${params.title}", status: "ready" };
}

console.log(JSON.stringify(appInfo()));
`,
    },
    {
      path: "test/index.test.js",
      content: `import assert from "node:assert/strict";
import { appInfo } from "../src/index.js";

assert.equal(appInfo().status, "ready");
console.log("All assertions passed");
`,
    },
    {
      path: "package.json",
      content: JSON.stringify(
        {
          name: slug,
          version: "0.1.0",
          type: "module",
          scripts: {
            start: "node src/index.js",
            test: "node test/index.test.js",
          },
        },
        null,
        2,
      ),
    },
  ];
}

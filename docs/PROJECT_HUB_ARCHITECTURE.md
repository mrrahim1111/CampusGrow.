# CampusGrow Project Hub — Architecture & Operations Guide

## 1. Architecture Overview
CampusGrow Project Hub transforms `/studio` and `/projects/[projectId]` into an integrated, mobile-first AI software development environment embedded inside CampusGrow (Next.js 16.5.1 App Router, React 19, TypeScript, Better Auth, PostgreSQL + Drizzle ORM, S3/local private file storage).

- **Unified Entry:** `/studio` presents the **Project Hub Home** (greeting, AI prompt entry, quick actions, stack filtering, recent projects) and a **4-Step Project Creation Wizard** (`Create New Project` → `Project Requirements` → `Technology Stack` → `AI Architecture`), alongside `Challenges` and `Assessments`. External standalone Workspace split UI has been consolidated directly into Project Hub.
- **IDE Workspace (`/projects/[projectId]`):** Provides 5 primary views (`Overview` | `AI` | `Files` | `Terminal` | `Preview`) plus integrated sub-views for **Testing & Debugging**, **Git & Version History**, and **Deployment & Settings**.

---

## 2. Database Schema & Migrations
Migration `server/db/migrations/0006_yielding_toad_men.sql` (generated from `server/db/schema/projects.ts` and `server/db/schema/project_hub.ts`) adds:
- **Projects extensions (`projects`):** `stack_json`, `repo_url`, `default_branch`, `archived_at`.
- **Planning & Intelligence:** `project_requirements`, `project_architectures`, `development_tasks`, `project_memories`.
- **Multi-Provider AI & Agents:** `ai_providers`, `ai_models`, `ai_executions`, `ai_agent_tasks`, `ai_usage_records`.
- **Execution, Testing, Versions & Deployment:** `execution_environments`, `execution_logs`, `project_tests`, `project_versions`, `project_deployments`.

All student project tables enforce ownership via `userId` and foreign-key cascades (`ON DELETE CASCADE`).

---

## 3. Multi-Provider AI Router & Specialist Agents
- **Encryption (`server/ai/crypto.ts`):** Admin-stored provider keys are encrypted with `aes-256-gcm` derived from `BETTER_AUTH_SECRET` and masked before ever leaving the server.
- **Providers (`server/ai/providers.ts`):** Google Gemini (with live model registry discovery), Groq, OpenRouter (enforces `:free` models under Free-First policy), Mistral AI, Cloudflare Workers AI, NVIDIA NIM API, Cohere v2, and Ollama.
- **Model Router (`server/ai/router.ts`):** Prioritizes free-tier/local providers by capability (`coding`, `architecture`, `planning`, `debugging`, `testing`, `security`, `documentation`, `chat`) with automatic fallback on `404`/`429`/`5xx` and per-day usage tracking.
- **11 Specialist Agents (`server/ai/agents.ts`):** `project_manager`, `software_architect`, `frontend_developer`, `backend_developer`, `database_engineer`, `debugging`, `testing`, `code_review`, `security`, `documentation`, and `deployment`, fed by budgeted file retrieval in `server/services/project-intelligence.ts`.

---

## 4. Isolated Execution, Preview, Versioning & Deployment
- **Execution (`server/execution/adapter.ts`):** Commands never run on the Next.js application host. Live terminal/test commands require `EXECUTION_RUNNER_URL` (+ optional `EXECUTION_RUNNER_TOKEN`) or `E2B_API_KEY`.
- **Preview (`getProjectPreviewBundle`):** Serves connected runner `previewUrl` if active, renders static `index.html` + CSS + JS bundles in a sandboxed `iframe` (`sandbox="allow-scripts"`), or honestly reports when an external runner is required.
- **Version Control & GitHub Sync (`server/services/version-service.ts`):** Records immutable workspace file snapshots, computes line diffs, supports 1-tap rollback, and syncs repositories via GitHub REST API using linked Better Auth GitHub OAuth tokens or `GITHUB_TOKEN`.
- **Deployment (`server/services/deployment-service.ts`):** Prepares target configs (`vercel.json`, `wrangler.toml`, `.github/workflows/pages.yml`, `Dockerfile`) and triggers Vercel deployments when `VERCEL_API_TOKEN` is configured, clearly flagging missing credentials or payment boundaries.

---

## 5. Environment Variables
All new keys are optional server-side variables documented with placeholders in `.env.example`:
- AI: `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `NVIDIA_API_KEY`, `COHERE_API_KEY`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`
- Execution & Deploy: `EXECUTION_RUNNER_URL`, `EXECUTION_RUNNER_TOKEN`, `E2B_API_KEY`, `VERCEL_API_TOKEN`, `VERCEL_TEAM_ID`, `CLOUDFLARE_PAGES_PROJECT`, `GITHUB_TOKEN`

---

## 6. Key API Routes
- `GET /api/projects/stacks` — Universal stack catalog + live sandbox capabilities
- `GET, POST /api/projects` & `GET, PATCH, DELETE /api/projects/[projectId]` — Project hub CRUD, archive/restore, & workspace bundle
- `POST /api/projects/[projectId]/duplicate` — Clone an existing project and all stored files into a fresh copy
- `GET, PUT, PATCH, DELETE /api/projects/[projectId]/files` — Read, upsert, rename (`PATCH`), or delete project files in S3/database storage
- `POST /api/projects/[projectId]/architecture` — Generate & approve architecture blueprints
- `GET, POST /api/projects/[projectId]/agents` — List & invoke 11 specialist AI agents (supports `?stream=1` SSE mode)
- `POST /api/projects/[projectId]/terminal` — Isolated container command execution
- `POST /api/projects/[projectId]/tests` — Automated test runner + optional Debugging Agent diagnostics
- `GET, POST /api/projects/[projectId]/versions` — Snapshots, line diffs, and rollback
- `POST /api/projects/[projectId]/git` — GitHub repository sync
- `GET, POST /api/projects/[projectId]/deploy` — Target readiness, config prep, and Vercel deploy
- `GET /api/projects/[projectId]/preview` — Live runner URL or sandboxed static bundle preview
- `GET /api/ai/models` — Configured student-selectable providers & token usage (`routeAiStream` & `routeAiEmbedding` adapters included)
- `GET, PATCH, POST /api/admin/providers` — Admin encrypted key management & provider health tests

---

## 7. Known Limitations
- Without `EXECUTION_RUNNER_URL` or `E2B_API_KEY` set in the server environment, isolated terminal commands and non-static framework servers (Next.js SSR, FastAPI, Flutter, Rust, etc.) cannot execute on Vercel's serverless host and return an explicit `503` setup prompt.
- Live one-click cloud deployments require `VERCEL_API_TOKEN` / Cloudflare tokens; otherwise Project Hub generates deployment config artifacts (`vercel.json`, `wrangler.toml`, `Dockerfile`) cleanly for external push.

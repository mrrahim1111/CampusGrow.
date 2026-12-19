# CampusGrow API Contracts

All protected endpoints resolve `userId` and `role` strictly from the server-side Better Auth session (`requireSession()`). Client-supplied user IDs are never trusted.

## Standard Error Envelope

Every error response includes an `x-request-id` header and JSON body:

```json
{
  "error": {
    "code": "BAD_REQUEST | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | RATE_LIMITED | PROVIDER_UNAVAILABLE | INTERNAL_ERROR",
    "message": "Human-readable message",
    "requestId": "uuid"
  }
}
```

## Endpoints

### Health & Authentication
- `GET /api/health` — Public. Checks PostgreSQL connectivity (`SELECT 1`) and returns `{ status: "ok" | "degraded", service: "campusgrow", database: "connected" | "error", timestamp }`.
- `GET | POST /api/auth/*` — Better Auth handler (email/password sign-up, sign-in, sign-out, session, OAuth callbacks).

### Profile, Account & Notifications
- `GET /api/profile` — Auth required. Returns `{ profile, account }`. `profile.age` is derived from `dateOfBirth`.
- `PUT /api/profile` — Auth required. Validates `fullName`, `dateOfBirth` (16+ enforced), `branch`, `college`, `yearOfStudy`, `semester`. Returns `{ profile }`.
- `PATCH /api/profile` — Auth required. Updates student avatar URL or verified data-URI image.
- `GET /api/preferences` — Auth required. Returns `{ preferences }`.
- `PATCH /api/preferences` — Auth required. Updates `theme`, `learningPace`, `emailNotifications`, `mentorHistoryEnabled`.
- `GET /api/notifications` — Auth required. Returns `{ notifications, unreadCount }`.
- `PATCH /api/notifications` — Auth required. Body `{ notificationId?, markAll? }`. Marks read notifications.
- `GET /api/account/export` — Auth required. Downloads user-scoped JSON data export across profile, learning, projects, and mentor records.
- `DELETE /api/account` — Auth required. Body `{ confirmEmail }`. Deletes user account, cascades owned records, and clears private project storage.

### Roles, Discovery & Roadmap
- `GET /api/roles` — Public catalog. Returns `{ roles }` with `skills`.
- `POST /api/roles/discover` — Auth required. Evaluates `{ interests, goals, preferredActivities, workStyle, consentToRetain }`. Returns `{ discoveryId, suggestions }` (top 3 explainable matches).
- `POST /api/roles/select` — Auth required. Body `{ roleSlug, selectionSource }`. Switches active role without deleting learning history, creates active `learning_roadmaps` + `roadmap_items`, and marks `onboardingStep = "completed"`.
- `GET /api/roadmap` — Auth required. Returns `{ roadmap }` with ordered `items`.

### Curriculum, Progress & Assessments
- `GET /api/curriculum` — Auth required. Returns `{ tracks }` nested with `courses -> modules -> lessons`.
- `GET /api/lessons/[lessonId]` — Auth required. Returns `{ lesson }` with published `lesson_versions` content (quiz correct answers omitted).
- `POST /api/lessons/[lessonId]/quiz` — Auth required. Body `{ answers }`. Scores 5-question check server-side, stores `quiz_attempts`, returns `{ attemptId, score, totalQuestions, passed, feedback }`.
- `GET /api/progress` — Auth required. Returns `{ progress }` for current user.
- `POST /api/progress` — Auth required. Body `{ lessonId, status, lastSectionIndex, durationMinutes? }`. Upserts `lesson_progress`, logs `learning_activity`, emits milestone notifications, and recalculates skills.
- `GET /api/progress/summary` — Auth required. Returns `{ completedLessons, totalLessons, overallProgressPercent, passedQuizzes, totalQuizAttempts, totalMinutesLast7Days, weeklySeries, roadmap, recentActivity }`.
- `GET /api/assessments` — Auth required. Returns `{ assessments, attempts }` (correct keys omitted).
- `POST /api/assessments` — Auth required. Body `{ assessmentId, answers }`. Scores server-side, stores `assessment_attempts` + `assessment_answers`, logs study activity, recalculates skills, returns `{ attempt, passed, correctCount, totalQuestions, feedback, recommendedLessonIds }`.
- `GET /api/dashboard` — Auth required. Returns `{ profile, roadmap, stats, nextUp, recommendedCourse, recommendedAssessment, recentProgress, recentAssessments }` from real persisted rows.
- `GET /api/skills` — Auth required. Returns `{ skills, summary }`.
- `GET | POST | DELETE /api/bookmarks` — Auth required. Manages user-owned bookmarks (`role`, `course`, `lesson`).

### AI Mentor
- `GET /api/mentor` — Auth required. Returns `{ conversations }`, or `{ conversation, messages }` when `?conversationId=<uuid>` is provided.
- `POST /api/mentor` — Auth required. Rate limit: 10 req/min + 40 req/day. Body `{ conversationId?, mode: "career_guide" | "code_helper" | "quiz_me", contextType, contextId?, message }`. Returns `{ conversationId, mode, reply, modelId, persisted }` via Gemini (`GEMINI_API_KEY`) or local Ollama (`OLLAMA_BASE_URL`), or `503 PROVIDER_UNAVAILABLE` if unconfigured.
- `DELETE /api/mentor?conversationId=<uuid>` — Auth required (owner only). Deletes owned conversation.

### Project Hub, Workspace & Execution
- `GET /api/projects` — Auth required. Returns `{ projects }` owned by user.
- `POST /api/projects` — Auth required. Body `{ title, description, templateSlug?, runtime }`. Creates project + initial starter files in private storage and returns `201 { project }`.
- `GET /api/projects/[projectId]` — Auth required (owner only). Returns `{ project, files, jobs, runs }`.
- `PATCH /api/projects/[projectId]` — Auth required (owner only). Updates `{ title?, description?, runtime? }` and increments `version`.
- `DELETE /api/projects/[projectId]` — Auth required (owner only). Deletes project and private storage folder.
- `GET | PUT | DELETE /api/projects/[projectId]/files` — Auth required (owner only). Reads, saves (with SHA-256 + private storage), or deletes project workspace files and increments `version`.
- `POST /api/projects/[projectId]/generate` — Auth required (owner only). Queues idempotent AI generation job (`generation_jobs`), writes validated files to private storage, and updates honest project status (`generated` / `failed`).
- `POST /api/projects/[projectId]/jobs` — Auth required (owner only). Body `{ jobId, action: "cancel" | "retry" }`.
- `GET | POST /api/project-templates` — Auth required. Lists challenges/templates and submits solutions.
- `GET /api/execution` — Auth required. Returns recent `{ runs }` owned by user.
- `POST /api/execution` — Auth required. Rate limit: 15 req/min. Body `{ projectId?, kind, runtime, code? }`. Delegates to `server/execution/adapter.ts` (E2B REST sandbox or configured isolated `EXECUTION_RUNNER_URL`; never executes in web process) or returns `503 PROVIDER_UNAVAILABLE`.

# CampusGrow — Database Schema Proposal (Step 2)

> **Status:** Proposed for review before creating or applying Drizzle migrations.  
> **Database:** PostgreSQL (separate instances for `development`, `staging`, `production`).  
> **ORM & Migrations:** Drizzle ORM + `drizzle-kit` SQL migrations in `server/db/migrations/`.  
> **Timezones:** All timestamps stored in UTC (`timestamptz`).

---

## 1. Entity Relationship Summary

```text
users (Better Auth)
 ├── 1:1 ── profiles (private student details; age derived from date_of_birth)
 ├── 1:1 ── user_preferences (theme, pace, notifications, mentor history toggle)
 ├── 1:N ── onboarding_responses ── 1:N ── role_discovery_results
 ├── 1:N ── user_role_selections ── N:1 ── career_roles ── M:N ── skills (via role_skills)
 ├── 1:N ── learning_roadmaps ── 1:N ── roadmap_items
 ├── 1:N ── lesson_progress ── N:1 ── lessons / lesson_versions
 ├── 1:N ── quiz_attempts ── N:1 ── lesson_versions
 ├── 1:N ── assessment_attempts ── 1:N ── assessment_answers
 ├── 1:N ── mentor_conversations ── 1:N ── mentor_messages
 ├── 1:N ── mentor_usage_daily
 ├── 1:N ── projects ── 1:N ── project_files / generation_jobs / execution_runs
 └── 1:N ── execution_runs (also supports standalone Coding Practice)
```

### Data Placement Strategy
- **Relational (PostgreSQL):** Users, profiles, preferences, role catalog, roadmaps, curriculum hierarchy, progress, assessments, mentor metadata, project metadata, job state, and audit logs.
- **Bounded JSONB:**
  - `onboarding_responses.interests_json`, `goals_json`, `discovery_answers_json`
  - `role_discovery_results.suggestions_json` (ranked roles + match explanations)
  - `lesson_versions.content_json` (structured lesson blocks + 5-question knowledge check)
  - `quiz_attempts.answers_json`
  - `assessment_questions.options_json`
  - `audit_events.metadata_json`
- **Private Object Storage (Cloudflare R2 / S3-compatible):** Large generated project files, build/test full logs (`log_storage_key`), and user-uploaded artifacts. PostgreSQL stores only `storage_key`, `size_bytes`, `sha256`, and ownership.
- **Derived (Never Persisted):**
  - `age`: Calculated on the server from `profiles.date_of_birth` against current UTC date so it never drifts or conflicts.
  - Dashboard completion percentages, streaks, and skill mastery summaries: Derived from `lesson_progress`, `quiz_attempts`, and `assessment_attempts`.

---

## 2. Domain Table Definitions

### A. `identity` Domain

1. **`users`, `sessions`, `accounts`, `verifications`** (Managed by Better Auth)
   - `users.id` (`uuid` / `text` PK), `email` (`text` unique, verified identity), `name`, `email_verified` (`boolean`), `image`, `role` (`'student' | 'admin'`, default `'student'`), `created_at`, `updated_at`.
   - `accounts` stores OAuth provider links (`google`, `github`, `credential`) with unique `(provider_id, account_id)`.

2. **`profiles`**
   - `user_id` (PK, FK → `users.id` `ON DELETE CASCADE`)
   - `full_name` (`text` NOT NULL)
   - `date_of_birth` (`date` NOT NULL)
   - `branch` (`text` NOT NULL) — engineering branch/discipline
   - `college` (`text` NOT NULL)
   - `year_of_study` (`smallint` NOT NULL, CHECK `1..6`)
   - `semester` (`smallint` NOT NULL, CHECK `1..12`)
   - `onboarding_step` (`text` NOT NULL, default `'profile'`) — `'profile' | 'role' | 'completed'`
   - `created_at`, `updated_at` (`timestamptz` NOT NULL)

3. **`user_preferences`**
   - `user_id` (PK, FK → `users.id` `ON DELETE CASCADE`)
   - `theme` (`text` NOT NULL, default `'system'`) — `'light' | 'dark' | 'system'`
   - `learning_pace` (`text` NOT NULL, default `'steady'`) — `'light' | 'steady' | 'intensive'`
   - `email_notifications` (`boolean` NOT NULL, default `true`)
   - `mentor_history_enabled` (`boolean` NOT NULL, default `true`)
   - `updated_at` (`timestamptz` NOT NULL)

4. **`onboarding_responses`**
   - `id` (`uuid` PK)
   - `user_id` (FK → `users.id` `ON DELETE CASCADE`, NOT NULL)
   - `interests_json` (`jsonb` NOT NULL)
   - `goals_json` (`jsonb` NOT NULL)
   - `discovery_answers_json` (`jsonb`) — nullable if consent declined
   - `consent_to_retain` (`boolean` NOT NULL, default `false`)
   - `completed_at` (`timestamptz`)
   - `created_at`, `updated_at` (`timestamptz` NOT NULL)
5. **`notifications`**
   - `id` (`uuid` PK), `user_id` (FK → `users.id` `ON DELETE CASCADE`), `kind` (`'milestone' | 'roadmap' | 'project' | 'assessment' | 'system'`), `title`, `body`, `href`, `is_read` (`boolean`), `created_at` (`timestamptz`). Indexed on `(user_id, is_read, created_at)`.

---

### B. `careers` Domain

1. **`career_roles`**
   - `id` (`uuid` PK), `slug` (`text` UNIQUE NOT NULL), `title` (`text` NOT NULL), `family` (`text` NOT NULL), `summary` (`text` NOT NULL), `day_to_day` (`text` NOT NULL), `is_active` (`boolean` NOT NULL default `true`), `created_at`, `updated_at`.
2. **`skills`**
   - `id` (`uuid` PK), `slug` (`text` UNIQUE NOT NULL), `name` (`text` NOT NULL), `category` (`text` NOT NULL).
3. **`role_skills`**
   - Composite PK `(role_id, skill_id)`, FKs to `career_roles.id` and `skills.id` (`ON DELETE CASCADE`), `importance` (`'core' | 'supporting'`).
4. **`role_discovery_results`**
   - `id` (`uuid` PK), `user_id` (FK → `users.id` `ON DELETE CASCADE`), `onboarding_response_id` (FK → `onboarding_responses.id` `ON DELETE SET NULL`), `suggestions_json` (`jsonb` NOT NULL), `created_at`.
5. **`user_role_selections`**
   - `id` (`uuid` PK), `user_id` (FK → `users.id` `ON DELETE CASCADE`), `role_id` (FK → `career_roles.id` `ON DELETE RESTRICT`), `selection_source` (`'direct' | 'discovery'`), `is_active` (`boolean` NOT NULL default `true`), `selected_at` (`timestamptz` NOT NULL), `deactivated_at` (`timestamptz`).
   - Partial unique index on `(user_id) WHERE is_active = true` so a student has at most one active target role while preserving full role-change history.
6. **`learning_roadmaps`**
   - `id` (`uuid` PK), `user_id` (FK → `users.id` `ON DELETE CASCADE`), `role_id` (FK → `career_roles.id` `ON DELETE RESTRICT`), `title` (`text` NOT NULL), `status` (`'active' | 'archived'`), `created_at`, `updated_at`.
7. **`roadmap_items`**
   - `id` (`uuid` PK), `roadmap_id` (FK → `learning_roadmaps.id` `ON DELETE CASCADE`), `item_type` (`'course' | 'lesson' | 'assessment' | 'project_template'`), `target_id` (`uuid` NOT NULL), `stage` (`'foundation' | 'core' | 'role_specific' | 'checkpoint'`), `position` (`integer` NOT NULL), `rationale` (`text` NOT NULL), `is_required` (`boolean` NOT NULL default `true`).

---

### C. `learning` Domain

1. **`tracks`** — `id`, `slug` (UNIQUE), `title`, `description`, `sort_order`, `is_published`.
2. **`courses`** — `id`, `track_id` (FK `ON DELETE RESTRICT`), `slug` (UNIQUE), `title`, `description`, `difficulty`, `estimated_minutes`, `sort_order`, `is_published`.
3. **`modules`** — `id`, `course_id` (FK `ON DELETE RESTRICT`), `slug`, `title`, `sort_order`. Unique `(course_id, slug)`.
4. **`lessons`** — `id`, `module_id` (FK `ON DELETE RESTRICT`), `slug`, `title`, `sort_order`, `current_version_id` (nullable FK → `lesson_versions.id`). Unique `(module_id, slug)`.
5. **`lesson_versions`** — `id`, `lesson_id` (FK `ON DELETE RESTRICT`), `version_number` (`integer` NOT NULL), `content_json` (`jsonb` NOT NULL), `is_published` (`boolean` NOT NULL), `created_at`. Unique `(lesson_id, version_number)`. Immutable once published.
6. **`lesson_progress`** — `id`, `user_id` (FK `ON DELETE CASCADE`), `lesson_id` (FK `ON DELETE RESTRICT`), `lesson_version_id` (FK `ON DELETE RESTRICT`), `status` (`'not_started' | 'in_progress' | 'completed'`), `last_section_index` (`integer` NOT NULL default `0`), `completed_at`, `updated_at`. Unique `(user_id, lesson_id)`.
7. **`quiz_attempts`** — `id`, `user_id` (FK `ON DELETE CASCADE`), `lesson_id` (FK `ON DELETE RESTRICT`), `lesson_version_id` (FK `ON DELETE RESTRICT`), `answers_json` (`jsonb` NOT NULL), `score` (`smallint` NOT NULL), `total_questions` (`smallint` NOT NULL CHECK `total_questions = 5`), `passed` (`boolean` NOT NULL), `created_at`.

---

### D. `assessment` Domain

1. **`assessment_definitions`** — `id`, `slug` (UNIQUE), `title`, `kind` (`'diagnostic' | 'topic'`), `course_id` (nullable FK → `courses.id`), `passing_score` (`smallint`), `time_limit_seconds` (`integer`), `is_published`.
2. **`assessment_questions`** — `id`, `assessment_id` (FK `ON DELETE CASCADE`), `prompt`, `options_json` (`jsonb`), `correct_option_key`, `explanation`, `related_lesson_id` (nullable FK → `lessons.id`), `sort_order`.
3. **`assessment_attempts`** — `id`, `user_id` (FK `ON DELETE CASCADE`), `assessment_id` (FK `ON DELETE RESTRICT`), `status` (`'in_progress' | 'submitted' | 'scored' | 'abandoned'`), `score` (`smallint`), `max_score` (`smallint`), `started_at`, `submitted_at`, `scored_at`.
4. **`assessment_answers`** — `id`, `attempt_id` (FK `ON DELETE CASCADE`), `question_id` (FK `ON DELETE RESTRICT`), `selected_option_key`, `is_correct` (`boolean`), `answered_at`. Unique `(attempt_id, question_id)`.

---

### E. `mentor` Domain

1. **`mentor_conversations`** — `id`, `user_id` (FK `ON DELETE CASCADE`), `title`, `mode` (`'career_guide' | 'code_helper' | 'quiz_me'`), `context_type` (`'general' | 'lesson' | 'project' | 'role'`), `context_id` (`uuid`), `created_at`, `updated_at`.
2. **`mentor_messages`** — `id`, `conversation_id` (FK `ON DELETE CASCADE`), `user_id` (FK `ON DELETE CASCADE`), `role` (`'user' | 'assistant'`), `content` (`text`), `model_id` (`text`), `token_count` (`integer`), `status` (`'completed' | 'failed' | 'rate_limited'`), `created_at`.
3. **`mentor_usage_daily`** — Composite PK `(user_id, usage_date)`, `request_count` (`integer` NOT NULL default `0`), `token_count` (`integer` NOT NULL default `0`).

---

### F. `projects` Domain

1. **`projects`** — `id`, `user_id` (FK `ON DELETE CASCADE`), `title`, `description`, `template_slug`, `runtime`, `status` (`'draft' | 'queued' | 'generating' | 'generated' | 'installing' | 'build_passed' | 'tests_passed' | 'running' | 'failed'`), `version` (`integer` NOT NULL default `1`), `storage_prefix`, `created_at`, `updated_at`.
2. **`project_files`** — `id`, `project_id` (FK `ON DELETE CASCADE`), `user_id` (FK `ON DELETE CASCADE`), `path` (`text` NOT NULL), `mime_type` (`text` NOT NULL), `storage_key` (`text` NOT NULL), `size_bytes` (`integer` NOT NULL), `sha256` (`text` NOT NULL), `updated_at`. Unique `(project_id, path)`.
3. **`generation_jobs`** — `id`, `project_id` (FK `ON DELETE CASCADE`), `user_id` (FK `ON DELETE CASCADE`), `idempotency_key` (`text` UNIQUE NOT NULL), `status` (`'queued' | 'running' | 'succeeded' | 'failed' | 'canceled'`), `prompt`, `model_id`, `summary`, `error_message`, `attempts` (`smallint` NOT NULL default `0`), `started_at`, `finished_at`, `created_at`.
4. **`execution_runs`** — `id`, `project_id` (nullable FK → `projects.id` `ON DELETE CASCADE`), `user_id` (FK `ON DELETE CASCADE`), `kind` (`'practice' | 'install' | 'build' | 'test' | 'run'`), `runtime`, `status` (`'queued' | 'running' | 'passed' | 'failed' | 'timed_out' | 'canceled'`), `exit_code` (`integer`), `stdout_excerpt`, `stderr_excerpt`, `log_storage_key`, `duration_ms`, `created_at`, `finished_at`.

---

### G. `audit` Domain

1. **`audit_events`** — `id`, `actor_user_id` (FK → `users.id` `ON DELETE SET NULL`), `action`, `target_type`, `target_id`, `metadata_json`, `request_id`, `created_at`.

### H. `billing` Domain (Deferred)
- `subscriptions`, `payment_events`, and `entitlements` are **excluded** from the initial migration until launch payment provider and target markets are confirmed.

---

## 3. Index Rationale

- **Owner-scoped lists:** `(user_id, updated_at DESC)` on `projects`, `mentor_conversations`, `lesson_progress`, `assessment_attempts`, `learning_roadmaps`.
- **Active role & roadmap lookup:** Partial unique index `(user_id) WHERE is_active = true` on `user_role_selections`; `(roadmap_id, position)` on `roadmap_items`.
- **Job & execution polling:** `(project_id, created_at DESC)` on `generation_jobs` and `execution_runs`; `(user_id, created_at DESC)` on `execution_runs` for Coding Practice history.
- **Curriculum navigation:** `(track_id, sort_order)` on `courses`, `(course_id, sort_order)` on `modules`, `(module_id, sort_order)` on `lessons`.

---

## 4. Ownership, Privacy, Retention & Recovery

- **Ownership enforcement:** Every user-owned query and mutation filters by `eq(table.userId, session.user.id)` in `server/db/repositories/`. `profiles.date_of_birth`, `college`, `branch`, `year_of_study`, and `semester` are never returned to public routes or sent to external AI providers.
- **Account deletion:** Deleting a `users` row cascades to personal records (`profiles`, `user_preferences`, `onboarding_responses`, `lesson_progress`, `quiz_attempts`, `assessment_attempts`, `mentor_conversations`, `projects`). A background cleanup removes associated object storage prefixes (`projects.storage_prefix`). `audit_events` sets `actor_user_id` to `NULL` to preserve security audit trails.
- **Backups & restores:** Automated daily snapshots in managed Postgres (Neon) plus pre-migration manual snapshots before staging/production releases. Restore drills must be verified before production launch.

---

## 5. Migration Sequence & Seed Strategy

1. `0000_silly_loners.sql`: Initial schema across `identity`, `careers`, `learning`, `assessment`, `mentor`, `projects`, and `audit`.
2. `0001_chunky_skullbuster.sql`: Expanded career catalog, 5-level curricula, skills intelligence, bookmarks, activity, and project templates/submissions.
3. `0002_tiny_speedball.sql`: Sub-courses, topics, lesson resources, and assessment multi-type grading extensions.
4. `0003_backend_completion_notifications_storage_modes.sql`: `notifications`, `learning_activity.duration_minutes`, `mentor_conversations.mode`, `projects.version`, `project_files.mime_type`, and `generation_jobs` prompt/model/summary metadata.

**Seed strategy:** Synthetic-only seed script (`scripts/seed.ts`) inserting 6–8 `career_roles` across software, AI/ML, data, cloud/DevOps, and security, skills, 1 sample track + 2 courses + lessons with immutable `lesson_versions` (including 5-question knowledge checks), and 1 diagnostic assessment.

---

## 6. Confirmed Decisions & Assumptions

1. **Minimum age policy (Confirmed):** `16+`. `profiles.date_of_birth` is validated on both client and server to ensure the student is at least 16 years old (in UTC) at profile creation/update. `age` is always derived from `date_of_birth` and never stored separately.
2. **Local PostgreSQL target (Confirmed):** A dedicated `campusgrow_dev` PostgreSQL 16 instance defined in `docker-compose.yml` (port `5432`, separate from any staging or production database).

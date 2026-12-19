# CampusGrow Production Deployment Runbook

## 1. Prerequisites & Hosting Environment (HTTPS)
Deploy CampusGrow behind TLS (`https://yourdomain.com`) and never expose non-localhost `http://` endpoints in staging or production.

Set these server-only secrets in your hosting secret manager (do **not** reuse local `.env.local` values):

| Variable | Purpose | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables HSTS header & strict email provider check |
| `NEXT_PUBLIC_APP_URL` | Public `https://` URL | Must match live HTTPS domain |
| `BETTER_AUTH_URL` | Auth base `https://` URL | Must match `NEXT_PUBLIC_APP_URL` |
| `BETTER_AUTH_SECRET` | Session signing key | Generate fresh per env: `openssl rand -base64 32` |
| `DATABASE_URL` | Hosted PostgreSQL | Supabase Transaction Pooler (`:6543`) + `?sslmode=require` (`prepare: false` already enabled in `server/db/index.ts`) |
| `RESEND_API_KEY` / `EMAIL_FROM` | Transactional email | Required for password reset in production (`server/email/adapter.ts`) |
| `GEMINI_API_KEY` | AI Mentor & Project Hub | Server-only (`server/ai/adapter.ts`) |
| `E2B_API_KEY` or `EXECUTION_RUNNER_URL` | Isolated sandbox execution | Never run user code in the web process (`server/execution/adapter.ts`) |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | Private object storage | S3 / Cloudflare R2 / Supabase S3 (`server/storage/project-storage.ts`) |
| `GOOGLE_*`, `GITHUB_*`, `MICROSOFT_*` | Optional OAuth | Register `https://yourdomain.com/api/auth/callback/<provider>` |

## 2. Database Migration, Seed & Admin Bootstrap
Run migrations and seed against your hosted database using its direct PostgreSQL connection string (`DIRECT_DATABASE_URL` or non-pooled port `5432` with `?sslmode=require`):

```bash
DATABASE_URL="postgresql://..." npm run db:migrate
DATABASE_URL="postgresql://..." npx tsx scripts/seed.ts
```

After your first operator account signs up via `/sign-up`, promote that user to `admin` cleanly on the server:

```bash
DATABASE_URL="postgresql://..." npx tsx scripts/promote-admin.ts operator@yourdomain.com
```

## 3. Backup & Restore Verification
Verify local backup/restore integrity before releases:

```bash
bash scripts/backup-restore-check.sh
```

For hosted Supabase / managed PostgreSQL, verify scheduled daily backups + Point-in-Time Recovery (PITR) and perform a periodic `pg_dump` / `pg_restore` test into a disposable database.

## 4. Post-Deploy Smoke Checks
1. `GET https://yourdomain.com/api/health` returns HTTP `200` with `"database": "connected"` and expected `"providers"` booleans.
2. Verify HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Referrer-Policy`).
3. Verify sign-up, minimum-age-16 onboarding, role selection, 5-level curriculum + lesson quiz persistence, AI Mentor, isolated sandbox run, and `/admin` curriculum publish gate.

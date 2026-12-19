# ADR 0001: Initial Technology Stack

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

CampusGrow requires a production-minded full-stack TypeScript foundation supporting:
- Server-rendered React with selective interactive client workspaces
- Strict, version-controlled PostgreSQL migrations
- Self-owned authentication (email/password + Google/GitHub OAuth) with custom student profile & onboarding fields
- Isolated code execution, durable background jobs, private object storage, and AI model adapters

## Decisions

1. **Web Framework:** Next.js (App Router) + React + TypeScript
2. **Styling:** Tailwind CSS v4 + centralized CSS variables in `styles/tokens.css`
3. **Validation:** Zod (shared schemas between client forms and server handlers)
4. **ORM & Migrations:** Drizzle ORM + `drizzle-kit` for explicit, reviewable SQL migrations
5. **Database:** PostgreSQL (local Docker for disposable dev; Neon for staging & production)
6. **Authentication:** Better Auth (stored in CampusGrow's PostgreSQL database, supporting email/password and OAuth)
7. **AI Adapter:** Gemini API behind `server/ai/` (provider-independent interface)
8. **Isolated Execution:** E2B behind `server/execution/` (microVM isolation for multi-file Project Hub and Coding Practice)
9. **Object Storage:** Cloudflare R2 (S3-compatible signed URLs) behind `server/storage/`
10. **Testing:** Vitest (unit/integration) + Playwright (E2E student journeys, theme, accessibility)
11. **Payments:** Deferred until launch provider and target markets are finalized.

## Consequences

- Zero vendor lock-in for auth or user data.
- External providers (AI, E2B, R2, email, payments) are isolated behind server-side adapters and are not assumed active until configured with valid credentials.

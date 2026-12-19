# CampusGrow Architecture

## Overview

CampusGrow is organized as a modular Next.js App Router application with strict boundaries between UI components, feature modules, server business services, database repositories, and external provider adapters.

## Layering Rules

1. **Routes (`app/`)**: Server Components by default. Route handlers validate inputs, verify authentication/ownership, delegate to `server/services/`, and return stable error envelopes.
2. **UI Primitives (`components/`)**: Reusable visual components consuming `styles/tokens.css` semantic variables. No business rules or direct database access.
3. **Feature Modules (`features/`)**: Domain-scoped UI, form schemas, and client state grouped by capability (`auth`, `onboarding`, `dashboard`, `curriculum`, `lessons`, `assessments`, `mentor`, `projects`, `execution`, `roles`, `profile`, `subscriptions`, `settings`).
4. **Server Services (`server/services/`)**: Product business logic, authorization checks, and orchestration.
5. **Repositories (`server/db/repositories/`)**: Typed Drizzle ORM queries scoped to explicit ownership.
6. **External Adapters (`server/ai/`, `server/execution/`, `server/storage/`, `server/payments/`)**: Provider-independent interfaces so external vendors can be configured or swapped without rewriting product logic.

## Visual & Theme System

- **Source of Truth:** [docs/brand-colours.md](brand-colours.md) and [styles/tokens.css](../styles/tokens.css).
- **Themes:** Purpose-built Light (`#F5FBF6` canvas) and Dark (`#102B24` canvas) themes using `[data-theme="light"]` and `[data-theme="dark"]` semantic tokens.

## Security & Truthful Status Principles

- All secrets stay server-side.
- Arbitrary student code never runs inside the Next.js web process.
- AI generation and project execution states (`queued`, `generating`, `generated`, `installing`, `build_passed`, `tests_passed`, `running`, `failed`) reflect actual verified operations.

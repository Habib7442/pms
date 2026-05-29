# Code Standards - ENT Clinic Silchar PMS

## General Principles

*   **Single Responsibility Principle**: Keep components, actions, and utility functions small, single-purpose, and modular.
*   **Locality of Behavior**: Put styles, validation schemas, and logic close to the components or pages that use them unless they are shared.
*   **Strict Security Gating**: Every data fetch, action, and route must proactively enforce authorization. Never assume client inputs or roles are safe.

## TypeScript Conventions

*   **Strict Mode**: Required throughout the workspace (`tsconfig.json` strict flag must be true).
*   **No Implicit Any**: Every function argument, return, and object type must be declared explicitly. Avoid `any` at all costs. Use `unknown` with narrow types if a payload's structure is uncertain.
*   **Type Guarding**: Utilize custom TS type guards and strict equality checks when dealing with user roles (`admin` | `doctor` | `receptionist`).

## Next.js (App Router) & React 19

*   **React Server Components (RSC) by default**: Pages and components should fetch data on the server. Keeps secrets and heavy database clients away from client-side bundles.
*   **Client Boundary Gating**: Use `"use client"` only for components containing browser interactivity (e.g. form fields, custom dropdowns, expandable timelines). Keep client boundaries as leaf nodes.
*   **Server Actions for Mutations**: All database changes (inserts, updates, deletes) must reside in Server Actions under `src/actions/`.
*   **Next.js 16 Warnings**:
    *   Avoid custom middlewares for DB queries. Middleware should be lightweight (Clerk session check only).
    *   When wrapping async operations in Suspense, ensure clean fallback skeletal views to avoid UI shifts.

## Styling Rules

*   **Tailwind Utility Patterns**: Style layout boundaries using custom classes matching `--bg-base`, `--bg-surface`, and `--text-primary`.
*   **No Inline Style Objects**: CSS properties must strictly inherit colors from the variables defined in `ui-context.md`.
*   **Print Stylesheets**: Implement printing-only utilities utilizing tailwind `print:` class prefixes to format clean prescriptions.

## Server Actions & API Design

*   **Strict Input Validation**: Zod must parse and clean all request payloads before performing any database tasks:
    ```typescript
    const parsedInput = patientSchema.safeParse(data);
    if (!parsedInput.success) {
      throw new Error("Invalid patient details");
    }
    ```
*   **Role Enforcement**: Every action must verify the active Clerk session and staff role. Utilize `requireRole(['admin', 'doctor'])` inside clinical updates.
*   **Error Boundaries**: Catch all Supabase and storage errors. Return consistent state schemas containing `{ success: boolean; data?: any; error?: string }` so the client forms can render precise errors.
*   **Audit Hook**: Every successful database mutation must trigger `writeAudit({ action, entityType, entityId })` in the same execution thread.

## Data & Storage Standards

*   **Cascades**: Ensure appropriate constraints in SQL schema. Deleting a patient record must cascade and cleanly remove all corresponding visits, prescriptions, and document records in the database.
*   **File Syncing**: Storing files in Supabase Storage must precede the insertion of records in the `patient_files` table. If the database record fails, delete the uploaded storage object to prevent orphans.
*   **Database Counters**: Never query `COUNT(*)` to generate sequential IDs. Sequential id generation (`ENT-YYYY-NNNN`) must be processed safely inside a PostgreSQL security definer transaction utilizing `reg_counters` rows and Row Locking (`on conflict do update set last = last + 1`).

## Folder Organization

We adhere strictly to the following layout:
*   `src/app/` — Global routes, layouts, pages.
*   `src/app/(app)/` — Gated application screens.
*   `src/actions/` — Server Actions (demographics, clinical notes, prescriptions, storage, audit logs).
*   `src/components/` — Shared structural page components (Timelines, Demographics panel, Search hub).
*   `src/components/ui/` — Precompiled, non-modified atomic elements (buttons, inputs, select cards).
*   `src/lib/` — Shared utility libraries:
    *   `supabase/`: DB Clients (Rsc serverside & Client browser).
    *   `validators.ts`: Declared Zod schemas.
    *   `auth.ts`: RBAC rules and synchronization helper tools.
*   `supabase/` — Canonical schema files (`01_schema.sql` through `05_seed.sql`).

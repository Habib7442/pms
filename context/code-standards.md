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
*   **Server Actions for Mutations**: All database changes (inserts, updates, deletes) must reside in Server Actions under `actions/`.
*   **Next.js 16 Warnings**:
    *   Read the relevant guide in `node_modules/next/dist/docs/` before using an unfamiliar API (see `AGENTS.md`).
    *   The app has no middleware, so each page, action and route checks access itself. Never query the database from middleware.
    *   When wrapping async operations in Suspense, ensure clean fallback skeletal views to avoid UI shifts.

## Styling Rules

*   **Tailwind Utility Patterns**: Style layout boundaries using the theme classes from `ui-context.md` (`bg-background`, `bg-card`, `text-foreground`, `border-border`).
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
*   **Role Enforcement**: Every action must verify the active staff session and role. Utilize `requireRole(['admin', 'doctor'])` inside clinical updates.
*   **Role-filtered Results**: Never return fields the caller's role may not see. Client component props reach the browser even when the UI hides them.
*   **Error Boundaries**: Catch all database and file errors. Return consistent state schemas containing `{ success: boolean; data?: any; error?: string }` so the client forms can render precise errors.
*   **Audit Hook**: Every successful database mutation must call `writeAuditLog(staffId, action, entityType, entityId, metadata)` after it commits.

## Data & Storage Standards

*   **Cascades**: Ensure appropriate constraints in SQL schema. Deleting a patient record must cascade and cleanly remove all corresponding visits, prescriptions, and document records in the database.
*   **File Syncing**: Write the file to disk before inserting the `patient_files` row. If the insert fails, delete the file to prevent orphans.
*   **SQL**: Use parameterised queries through `lib/db.ts`. Use a transaction when one action writes to several tables.
*   **Dates**: Treat `DATE` columns as `YYYY-MM-DD` strings; do not convert them with `toISOString()`.
*   **Zero Values**: Use `??` rather than `||` for numbers, so that `0` is kept.
*   **Database Counters**: Never query `COUNT(*)` to generate sequential IDs. Sequential id generation (`ENT-YYYY-NNNN`) must be processed safely inside a PostgreSQL security definer transaction utilizing `reg_counters` rows and Row Locking (`on conflict do update set last = last + 1`).

## Folder Organization

There is no `src/` folder. We adhere to the following layout:
*   `app/` — Routes, layouts, pages. Form components sit beside the page that uses them.
*   `app/(app)/` — Gated application screens.
*   `app/api/` — NextAuth handlers and file streaming.
*   `actions/` — Server Actions (patients, visits, files, staff).
*   `components/` — Shared components; `components/ui/` holds unmodified shadcn elements.
*   `lib/` — Shared server and client utilities (database, auth, audit, files, validators).
*   `db/` — Schema SQL.
*   `scripts/` — One-off setup scripts.
*   `types/` — Type declarations.

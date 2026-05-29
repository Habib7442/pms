# AI Workflow Rules - ENT Clinic Silchar PMS

## Development Approach

We build the ENT Patient Management System incrementally following **strict spec-driven development**. The context files inside `context/` act as our workspace source of truth. We implement one feature unit at a time, always verifying it before proceeding. We do not invent speculative code or design patterns.

## Scoping Rules

*   **One Unit at a Time**: Complete a single, narrow unit defined in the build plan before requesting new instructions or initiating a separate task.
*   **Incremental Progress**: Keep modifications confined strictly to the files related to the current unit. Do not modify files that do not directly contribute to completing the active spec.
*   **Single-boundary Updates**: Do not mix UI enhancements, database schema adjustments, and background file uploads in one massive commit. Build the schema first, then wire the API/actions, then style the UI shell.

## When to Split Work

If a feature unit attempts to touch multiple layers simultaneously, split it into sequential tasks:
1.  **Phase 1 (Database/SQL)**: Run database migrations, configure security helper functions, write indexes, and deploy RLS policies in Supabase.
2.  **Phase 2 (Server Actions/APIs)**: Declare Zod schemas, write server functions, add RBAC authentication logic, test edge permissions, and execute audit logging.
3.  **Phase 3 (UI Shell & Wiring)**: Implement responsive mock pages using static components, connect form inputs to the Server Actions, style details, and test layouts.

## Handling Missing or Ambiguous Requirements

*   **No Speculative Features**: If a clinical workflow step, form field, or data relation is omitted from the PRD, do not guess. Add it as an item in `progress-tracker.md` and alert the user.
*   **Context Refinement**: Any architectural, database, or styling decision resolved in discussion must be written back into the relevant context files (`architecture.md`, `ui-context.md`, or `code-standards.md`) before implementation.

## Protected Files

Do not modify the following files without explicit instructions:
*   `components/ui/*` — Atomic UI elements (e.g. `button.tsx`, `card.tsx`). These are precompiled standard pieces.
*   `AGENTS.md` / `CLAUDE.md` — Core instructions directing the development agent.

## Keeping Documentation in Sync

The following files must be updated immediately upon making corresponding code changes:
*   `context/progress-tracker.md` — Must be updated at the end of every successful task or unit to log completed actions, open questions, and next steps.
*   `context/architecture.md` — Update if a new database table, index, or background service role requirement is introduced.
*   `context/ui-context.md` — Update if a new color token, border radius style, or printable layout selector is added.

## Verification Checklist Before Closing a Unit

Every completed spec or unit must satisfy this checklist:
1.  **Strict Type Checking**: Verify that `npm run build` or `npx tsc --noEmit` passes without a single TypeScript error.
2.  **No Warnings or Console Errors**: Review browser devtools (console logs) and terminal server logs for warning flags or unhandled errors.
3.  **Permission Validation**: Test database access boundaries. Verify that a mocked Receptionist session token is successfully blocked from querying clinical encounter tables.
4.  **Responsive Layout**: Check display scaling. Confirm the UI renders cleanly on tablet viewports and that form pages are keyboard navigable.
5.  **Documentation Update**: Ensure the completed feature is checked off inside `progress-tracker.md` and that session notes provide a clear path to continue.

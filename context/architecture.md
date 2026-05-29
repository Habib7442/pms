# Architecture Context - ENT Clinic Silchar PMS

## Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js (v16.2.6, App Router, TypeScript, React 19) | Server components + server actions to protect secrets, enforce authorization, and render pages. |
| **UI Styling** | Tailwind CSS (v4) + Radix UI + shadcn/ui | Beautiful, responsive, theme-tailored clinical layout. |
| **Authentication**| Clerk | Invite-only authentication, staff session tokens, MFA for admins. |
| **Database** | Supabase Postgres (Mumbai / ap-south-1) | Relational database housing core tables, fuzzy pg_trgm indexes, and strict Row Level Security (RLS) policies. |
| **File Storage** | Supabase Storage (Private Bucket) | Storage for patient PDF and image uploads (`patient-files`). |
| **Validation** | Zod | Unified input validation schemas on the server boundary. |
| **Deployment** | Vercel | Production hosting, SSL, and serverless edge functions. |

## System Boundaries

The application is strictly modularized to isolate logical responsibilities:
- `supabase/` — Contains SQL migrations (`01_schema.sql` through `05_seed.sql`) defining the canonical tables, GIN fuzzy indexes, definer functions, and RLS policies. The database is the ultimate authority.
- `src/app/(app)/` — Defines the protected area where clinic staff operate. Gated by Clerk middleware.
  - `/patients/` — Search page, listing recent patients.
  - `/patients/new/` — Demographic registration.
  - `/patients/[id]/` — Beautiful patient history timeline view.
  - `/patients/[id]/visits/new/` — Doctor-only encounter interface.
  - `/admin/staff/` — Admin-only user invite and role management dashboard.
- `src/actions/` — Server Actions forming the strict mutation boundary. Checks roles (`requireRole`), validates inputs via Zod, and queries Supabase.
- `src/lib/supabase/` — Defines clients:
  - `server.ts`: Creates a `userClient` utilizing Clerk session token (queries run *as* the logged-in staff member, enforcing RLS) or `adminClient` using the database `service_role` key (bypasses RLS for syncing, audit logging, and signing storage URLs).
  - `client.ts`: Browser-bound Supabase client.
- `src/lib/auth.ts` — Clerk-to-Supabase user syncing logic and route-role authorization checks.
- `src/lib/audit.ts` — Server Action for append-only audit logging via the `service_role` client.
- `src/lib/validators.ts` — Strict Zod schema declarations.

## Storage Model

### Supabase Postgres Database
*   **staff**: Mirrors Clerk staff accounts; holds Clerk ID, name, email, role, and active status. Role is checked directly inside SQL RLS policies.
*   **patients**: Demographic metadata, guardian details, allergies, and unique `registration_no`.
*   **visits**: Chronological ENT examination findings, complaints, follow-up dates.
*   **prescriptions** & **prescription_items**: Standard medication fields linked to a clinical encounter.
*   **patient_files**: Metadata about uploaded records (file size, type, path, category, uploader).
*   **audit_log**: Append-only records of sensitive actions.
*   **reg_counters**: Simple counter table to safely increment and generate unique sequential registration IDs per calendar year.

### Supabase Storage (Private Object Bucket)
*   **Bucket name**: `patient-files`
*   **Path structure**: `/patients/{patient_id}/{year}/{uuid}-{original_filename}`
*   **Access model**: Files are strictly private. The database stores the path. To read or download, the server generates a short-lived signed URL (e.g. expiring in 60 seconds). No long-lived public access links are ever allowed.

## Auth and Access Model

1.  **Staff Sync**: Clerk is the Identity Provider. Upon sign-in, Next.js server components verify the Clerk session token. If the user is authenticated, the app calls `syncStaff()` to copy the Clerk user info (metadata, name, email, role) into the Postgres `staff` table using the `adminClient` (bypassing RLS).
2.  **Row Level Security (RLS)**: Row Level Security is enabled on **all** Postgres tables (default-deny). 
    *   Auth tokens contain the Clerk user id (`sub` claim).
    *   Supabase maps this claim using `auth.jwt() ->> 'sub'`.
    *   Custom security definer functions check the `sub` against the `staff` table to verify the user's role and `is_active` status.
3.  **Client Types**:
    *   **User Client**: Employs the anonymous key and attaches the Clerk JWT session token. RLS applies.
    *   **Admin Client**: Employs the `service_role` key. It bypasses RLS policies and must **only** be executed server-side.

## Invariants

The PMS codebase must never violate these architectural rules:
1.  **Defense-in-depth Role Gating**: All mutations inside Server Actions **must** run `requireRole` check *before* executing database calls. The database must also enforce this check via RLS policies.
2.  **No Direct Database Service-Role Exposure**: The Vercel browser bundle must never contain the `SUPABASE_SERVICE_ROLE_KEY`. It must remain purely server-side.
3.  **Strict File Privacy**: The `patient-files` storage bucket must never be set to "Public". Files must only be retrieved via server-side generated short-lived signed URLs.
4.  **Append-only Audit Logging**: Logs inside the `audit_log` table must be written via the `adminClient` (service role) to prevent RLS suppression, and must be immutable (no updates, no deletions).
5.  **No Raw Schema Insertion**: All input payloads from client forms must be validated via Zod schemas at the server boundary before any database operations.
6.  **Active Status Invariant**: If a staff member has `is_active = false` in the `staff` table, all database RLS queries (both read and write) must immediately fail for their token.

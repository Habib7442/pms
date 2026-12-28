# Architecture Context - ENT Clinic Silchar PMS

The system is **fully on-premise**. The app, login, database and patient files all run on the doctor's PC, and staff use it from other clinic PCs over the LAN. No patient data goes to a cloud service, and it must keep working without internet.

`project_docs/architecture.md` and `project_docs/setup.md` hold the original design and install runbook. Where they differ from this file, this file describes the code as it is.

## Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.2.6 (App Router, TypeScript, React 19) | Server components and server actions keep secrets and data access on the host. |
| **UI Styling** | Tailwind CSS v4 + Radix UI + shadcn/ui, Lucide icons, Sonner toasts | Light clinical theme (see `ui-context.md`). |
| **Authentication** | Auth.js / NextAuth v5 beta, Credentials provider | Local email + password login with a JWT session cookie. |
| **Password hashing** | argon2id (`@node-rs/argon2`) | Hash and verify in `lib/password.ts`. |
| **Database** | Local PostgreSQL via `pg` Pool | Parameterised SQL only, through `lib/db.ts`. |
| **File Storage** | Local folder set by `FILE_STORAGE_DIR` | Private patient PDFs and images, outside the web root. |
| **Validation** | Zod | Input validation on the server boundary. |
| **Hosting** | `next start` on the clinic PC; Caddy for HTTPS (planned in the runbook) | LAN access only. |

## System Boundaries

There is no `src/` folder; paths are relative to the project root and `@/` maps to it.

- `auth.ts`, `auth.config.ts` — NextAuth setup: credential check, lockout, session callbacks.
- `app/sign-in/` — Login page and form.
- `app/(app)/` — Protected staff area. `layout.tsx` redirects anyone without an active staff record.
  - `/` — Dashboard.
  - `/patients` — Search and recent patients.
  - `/patients/register` — Registration.
  - `/patients/[id]` — Profile, visit timeline, files, prescription print sheet.
  - `/patients/[id]/edit`, `/patients/[id]/upload` — Edit demographics, upload files.
  - `/patients/[id]/visit/new`, `/patients/[id]/visit/[visitId]/edit` — Doctor/admin only.
  - `/admin/staff` — Admin only: create staff, change roles, reset passwords, suspend.
  - `/settings`, `/help` — Own profile name, user guide.
- `app/api/files/[id]/route.ts` — Authenticated file streaming.
- `app/api/auth/[...nextauth]/route.ts` — NextAuth handlers.
- `actions/` — Server actions, the only mutation boundary: `patients.ts` (patients, visits, prescriptions, files), `admin.ts` (staff), `staff.ts` (own profile).
- `lib/` — `db.ts` (pool), `auth.ts` (`getCurrentStaff`, `requireStaff`, `requireRole`), `audit.ts`, `files.ts`, `password.ts`, `validators.ts`, `avro.ts` (Bengali phonetic typing), `store/auth-store.ts` (client user state).
- `db/schema.sql` — Core tables and indexes.
- `scripts/create-admin.ts` — Bootstraps the database and first admin (see below).

There is no `middleware.ts` or `proxy.ts`. Every page, action and route must do its own check.

## Storage Model

### PostgreSQL
*   **staff**: Login identity, role, `is_active`, password hash and lockout fields. `clerk_user_id` is a deprecated leftover.
*   **patients**: Demographics, allergies, unique `registration_no`.
*   **visits**: ENT findings, diagnosis, advice, follow-up date.
*   **prescriptions** & **prescription_items**: Medicines linked to a visit.
*   **patient_files**: File metadata, optionally linked to a visit. Category `observation` marks images pasted into a visit: doctor/admin only, always linked to a visit, printed on the Rx.
*   **audit_log**: Record of sensitive actions.
*   **reg_counters**: Per-year counter behind `next_registration_no()`.

**Dates**: `DATE` columns are returned as plain `YYYY-MM-DD` strings (type parser in `lib/db.ts`). Do not turn them into `Date` objects and back with `toISOString()` on the server; in IST that moved dates back a day. `timestamptz` columns still arrive as `Date` objects.

**Database setup**: `db/schema.sql` is not complete on its own. `scripts/create-admin.ts` applies it, then adds the password and lockout columns, the `updated_at` triggers and `next_registration_no()`. Run:

`npx tsx scripts/create-admin.ts <email> <fullName> <password>`

### Files
*   **Path**: `{FILE_STORAGE_DIR}/patient/{patient_id}/{year}/{uuid}-{safe_name}`; the database stores the relative part. Defaults to `data/files` if the variable is unset.
*   **Limits**: PDF, JPEG, PNG, WebP; 15 MB.
*   **Access**: Only through `/api/files/[id]`, which checks for an active staff session, writes an audit entry and sends the file. There are no public or signed URLs.

## Auth and Access Model

1.  **Sign-in**: `authorize()` in `auth.ts` loads the staff row by email, checks `is_active` and `locked_until`, then verifies the password. Five failures lock the account for 15 minutes.
2.  **Error codes**: Failures throw `CredentialsSignin` subclasses. On the client `res.error` is always `CredentialsSignin`; the reason (`invalid_credentials`, `account_locked`, `account_deactivated`) is in `res.code`.
3.  **Every request**: `getCurrentStaff()` reloads the staff row, so role changes and suspension apply on the next request. Do not trust the role in the session token for authorization.
4.  **Accounts**: No public sign-up. Admins create staff and reset passwords.
5.  **No Row Level Security**: Only the app server talks to PostgreSQL, so permissions are enforced in server code.

### Role permissions

| Capability | Admin | Doctor | Receptionist |
| :--- | :--- | :--- | :--- |
| Search, register, edit demographics | Yes | Yes | Yes |
| Read or write visits and prescriptions | Yes | Yes | No (visit IDs and dates only) |
| Upload and view files | Yes | Yes | Yes, except observation images |
| Delete files | Any | Own uploads | Own uploads |
| Manage staff | Yes | No | No |

## Environment Variables

All are server-only: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `FILE_STORAGE_DIR`.

## Demo Mode

Setting `NEXT_PUBLIC_DEMO_MODE=true` at build time gives a version that needs no database, for showing the app on Vercel. Never set it on the clinic installation.

- **Login**: one admin account from `DEMO_EMAIL` and `DEMO_PASSWORD`. `AUTH_SECRET` is also required.
- **Data**: fictional sample records in the browser's local storage (`lib/demo/store.ts`), about 5 MB. Nothing is sent to the server, so each browser has its own data.
- **Code**: client components import actions from `lib/client-actions.ts`, which picks the server actions or `lib/demo/actions.ts`. Server pages render `components/demo/demo-pages.tsx` in demo mode. A new action used by a client component needs an entry in both files.

## Invariants

1.  **Check roles on the server**: Every action, page and route calls `requireStaff` or `requireRole` (or an equivalent active-staff check) before touching data.
2.  **Filter before sending**: Data a role may not see must not be queried or returned for it. Hiding it in the UI is not enough, because props reach the browser.
3.  **Server-only secrets**: Never expose the environment variables above or use a `NEXT_PUBLIC_` prefix for them.
4.  **Private files**: Never store patient files under `public/` or serve them outside the authenticated route.
5.  **Append-only audit log**: Write through `writeAuditLog()`; never update or delete entries. This is a code convention; the database does not enforce it.
6.  **Validate input**: Client payloads are validated on the server, with parameterised SQL only.
7.  **Suspension is immediate**: Staff with `is_active = false` lose access on their next request.
8.  **No cloud dependency at runtime**: Do not add services that need internet or send patient data off the host.

## Known Gaps

Differences between the design and the code are tracked in `progress-tracker.md`.

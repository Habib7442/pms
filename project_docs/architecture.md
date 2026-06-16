Technical Architecture
ENT Clinic Silchar — Patient Management System (On-Premise / LAN)
Version	1.2 — on-premise, local login, fully offline
Last updated	2026-06-10
Stack	Next.js (App Router, TypeScript) · Auth.js (local login) · Local PostgreSQL · Local file storage · Caddy (HTTPS on LAN)
Runs on	The doctor's PC, accessed by clinic staff over the LAN
Companion doc	PRD.md
1. System Overview & Principles
A single-clinic, staff-only, on-premise web app. The Next.js app, login system, PostgreSQL database, and all patient files run on one clinic PC (the "host"). Other clinic computers use it through a browser over the LAN. There is no cloud dependency — the system runs fully offline.

Why this shape: the doctor wants to avoid recurring cloud fees, keep all patient data in the clinic, and never be locked out by an internet outage.

Design principles

Everything local. App, data, files, and login all live in the clinic; works with the internet unplugged.
One door to the data. Only the app server touches the database and file folder; browsers never do. Authorization lives in that server layer.
Least privilege. Clinical data is gated; receptionist can't read notes/prescriptions.
Defense in depth. HTTPS on the LAN + login + server-side role checks + private file routes + disk encryption + backups.
Fast by construction. Local LAN + local Postgres means tiny latency; we keep it that way with production builds, pooling, and indexes.
2. Tech Stack
Layer	Choice	Why
Framework	Next.js (App Router) + TypeScript	Server components + server actions keep all data logic and secrets on the host; the browser only renders.
UI	Tailwind CSS (+ optional shadcn/ui)	Fast, clean, consistent.
Login	Auth.js (NextAuth v5), Credentials provider	Local email/password login; secure session cookies; no external service; works offline.
Password hashing	argon2id (@node-rs/argon2, prebuilt for Windows)	Strong, modern hashing; easy on a Windows host.
Database	Local PostgreSQL (on the host PC)	Same relational schema; runs entirely in-clinic.
DB access	node-postgres (pg) Pool or a typed query builder (Drizzle/Kysely)	Server-only, pooled, parameterised queries.
Files	Local filesystem folder (e.g. D:\ENTClinicFiles)	On the clinic's drive; no cloud.
HTTPS	Caddy reverse proxy	Encrypts logins/sessions on the LAN (we now handle passwords ourselves).
Process mgmt	NSSM (Windows service) or pm2	Auto-start the app on boot; keep it running.
Backups	pg_dump + file copy via Task Scheduler	Nightly DB + files backup to a second drive.
Auth library note: Auth.js Credentials uses a JWT session strategy (encrypted httpOnly cookie) — fast, no per-request session DB lookup. Instant revocation is handled by checking is_active from the DB on each request (we already load the staff row for role). If you later want database-backed sessions, built-in 2FA, and self-service password reset out of the box, better-auth is a drop-in-class alternative; the rest of this architecture is unchanged.

3. High-Level Architecture (LAN topology)
flowchart TB
  subgraph LAN["Clinic LAN — not exposed to the public internet"]
    direction LR
    R["Reception PC (browser)"]
    D["Consultation PC (browser)"]
    subgraph HOST["Doctor's PC (host / server)"]
      CADDY["Caddy reverse proxy — HTTPS"]
      APP["Next.js app (next start) + Auth.js"]
      PG[("Local PostgreSQL")]
      FSD["File folder on hard drive<br/>e.g. D:\\ENTClinicFiles"]
    end
    BK["Backup drive (second/external) — nightly"]
  end

  R -->|HTTPS| CADDY
  D -->|HTTPS| CADDY
  CADDY --> APP
  APP --> PG
  APP --> FSD
  PG -->|pg_dump| BK
  FSD -->|file copy| BK
No cloud box anywhere — the whole system is inside the clinic.

4. Login & Request Flow (fully local)
sequenceDiagram
  participant B as Staff Browser (LAN)
  participant P as Caddy (HTTPS)
  participant A as Next.js + Auth.js (host PC)
  participant DB as Local PostgreSQL
  participant FS as Local file folder

  B->>P: Open https://clinic.local, submit email + password
  P->>A: forward
  A->>DB: load staff by email
  A->>A: verify argon2id hash, check is_active + lockout
  A-->>B: set encrypted httpOnly session cookie
  Note over B,A: subsequent requests send the session cookie
  B->>P: request (with session cookie)
  P->>A: forward
  A->>A: read session → user id + role
  A->>DB: check role allows action, then read/write data
  A->>FS: read/write file (if applicable)
  A-->>B: rendered page / streamed file
Everything above happens on the LAN; no external network is involved.

5. Authorization Model (app-layer)
Auth.js answers "who are you?" (verifies the password, issues the session). The local staff table answers "what may you do?" (role + is_active).

Every server action and file route:
reads the Auth.js session → user id,
loads the staff row, checks is_active,
calls requireRole([...]) to enforce the permission matrix,
runs the parameterised query / file operation,
writes an audit_log entry.
Deactivating a staff member (is_active = false) blocks them on the next request, even mid-session.
Why no Row Level Security? Only the app server reaches Postgres — the browser never holds DB credentials. So the server layer is the correct, sufficient place to enforce roles. All access is funneled through one server-side data module so checks can't be bypassed.

6. Data Model
erDiagram
    staff ||--o{ patients : "registered_by"
    staff ||--o{ visits : "doctor"
    patients ||--o{ visits : "has"
    visits ||--o{ prescriptions : "produces"
    prescriptions ||--o{ prescription_items : "contains"
    patients ||--o{ patient_files : "has"
    visits ||--o{ patient_files : "optionally linked"
    staff ||--o{ audit_log : "actor"

    staff {
      uuid id PK
      text email UK "login id"
      text password_hash "argon2id"
      text full_name
      text role "admin|doctor|receptionist"
      boolean is_active
      boolean must_change_password
      int failed_login_attempts
      timestamptz locked_until
    }
    patients {
      uuid id PK
      text registration_no UK "ENT-2026-0001"
      text full_name
      text phone
      date date_of_birth
      text allergies
    }
    visits {
      uuid id PK
      uuid patient_id FK
      uuid doctor_id FK
      text ear_findings
      text nose_findings
      text throat_findings
      text diagnosis
    }
    prescriptions { uuid id PK
      uuid visit_id FK
      uuid patient_id FK }
    prescription_items { uuid id PK
      uuid prescription_id FK
      text drug_name }
    patient_files { uuid id PK
      uuid patient_id FK
      text storage_path
      text category }
    audit_log { bigint id PK
      text action
      text entity_type }
staff now stores the login identity (email + password_hash) plus lockout fields — Auth.js verifies against this table. No separate Auth.js adapter tables are needed for the Credentials+JWT strategy.
patient_files.storage_path holds a relative path on the local drive.
Trigram (pg_trgm) indexes on patients.full_name and patients.phone power fast fuzzy search. Full DDL in Appendix A.
7. Local File Storage Design
One private folder on the hard drive, set via FILE_STORAGE_DIR (e.g. D:\ENTClinicFiles), kept outside the web root — ideally on a second/external drive.
Path layout: {FILE_STORAGE_DIR}/patient/{patient_id}/{yyyy}/{uuid}-{safeFileName}. The DB stores the relative part.
Upload (server action): validate type ∈ {JPEG, PNG, WebP, PDF} and size ≤ 15 MB → write bytes to disk → insert patient_files row → audit. (Node.js runtime.)
Download/view (authenticated route): GET /api/files/[id] → verify session → load the row → requireStaff() → stream from disk with correct Content-Type, Content-Disposition, Cache-Control: private, no-store. No public/static file URL.
Delete: admin or uploader → remove from disk + DB → audit.
8. Application Structure
ent-clinic/
├── middleware.ts                 # Auth.js route protection (all routes except sign-in)
├── auth.ts                       # Auth.js config (Credentials provider, callbacks)
├── next.config.ts                # secure HTTP headers
├── scripts/create-admin.ts       # one-off: create the first admin (hashes password)
├── db/
│   ├── 01_schema.sql             # extensions, tables, indexes
│   └── 02_functions.sql          # reg-number generator, updated_at triggers
└── src/
    ├── app/
    │   ├── sign-in/               # local email/password sign-in form
    │   ├── (app)/                 # protected area
    │   │   ├── dashboard/
    │   │   ├── patients/          # search + list
    │   │   │   ├── new/           # registration form
    │   │   │   └── [id]/          # patient history timeline
    │   │   │       └── visits/new # new visit + prescription (doctor)
    │   │   └── admin/staff/       # create/manage staff, roles, passwords (admin)
    │   └── api/files/[id]/        # authenticated file streaming route (Node runtime)
    ├── actions/                   # server actions (auth, patients, visits, prescriptions, files)
    ├── lib/
    │   ├── db.ts                  # PostgreSQL pool (server-only); single data-access entry
    │   ├── auth.ts                # session helpers, requireStaff, requireRole, can{}
    │   ├── password.ts            # argon2id hash/verify + lockout logic
    │   ├── files.ts               # disk read/write + validation
    │   ├── audit.ts               # writeAudit()
    │   └── validators.ts          # Zod schemas
    └── types/db.ts                # row types
All mutations are Server Actions (server-only): requireRole(...) → Zod validate → parameterised query / disk write → audit → revalidate. Secrets (AUTH_SECRET, DATABASE_URL) stay on the host.

9. Performance & Responsiveness ("smooth and lag-less")
On-prem is actually a performance advantage — there's no cloud round-trip. We protect that:

Technique	Effect
Run the production build (next build + next start), never next dev	Dev mode is far slower; production is the difference between sluggish and snappy.
LAN + local Postgres	Network hop is sub-millisecond; queries don't leave the building.
DB connection pooling (pg Pool)	Reuses connections — no per-request connect cost.
Indexes: trigram on name/phone, btree on patient_id/visit_date	Search and history queries stay fast as data grows.
Server Components render data server-side (next to the DB)	Minimal JavaScript shipped to the browser; pages paint quickly.
Pagination / limit on search + lists	Never load thousands of rows at once.
Debounced search-as-you-type (~250 ms)	Feels live without hammering the DB.
Image thumbnails for scans; lazy-load files; stream large PDFs	History page stays light even with many attachments.
Route prefetching + loading skeletons	Navigation feels instant; no blank waits.
Optimistic UI on save where safe	The form responds immediately.
Host hardware guidance: an SSD (not HDD) and 8 GB+ RAM make Postgres + Node feel instant. The app itself is light; disk speed is the main factor for snappy search and file access.

10. Security Architecture (Defense in Depth, on-prem)
Layer	Control
Network	App/port bound to the LAN; Windows Firewall allows the port on the private profile only; no public port-forwarding.
Transport	HTTPS via Caddy so passwords/sessions are encrypted on the LAN; secure headers (HSTS, X-Frame-Options: DENY, nosniff, Referrer-Policy, Permissions-Policy).
Authentication	Auth.js Credentials; argon2id password hashing; first-login password change; account lockout after repeated failures; encrypted httpOnly session cookie.
Edge	Middleware protects every route; unauthenticated → sign-in.
Application	Server actions/routes enforce role (requireRole) before any data access; Zod validation; parameterised SQL (no injection).
Files	Outside web root; served only via the authenticated /api/files/[id] route; type/size validated.
Data at rest	Full-disk encryption (BitLocker) on host + backup drives.
Secrets	AUTH_SECRET, DATABASE_URL are server-only env vars; never NEXT_PUBLIC_.
Recovery	Nightly automated backups (DB + files) to a second drive; periodic restore test.
Observability	Append-only audit log (local DB), admin-readable; logs failed logins.
11. Environment Variables
Variable	Scope	Purpose
AUTH_SECRET	server	Signs/encrypts Auth.js session cookies (generate a long random value)
AUTH_URL	server	App URL on the LAN, e.g. https://clinic.local
DATABASE_URL	server	postgresql://user:pass@localhost:5432/entclinic
FILE_STORAGE_DIR	server	e.g. D:\ENTClinicFiles (outside web root)
No cloud keys, no third-party auth origins to register.

12. Authentication & Account Lifecycle (local)
Sign-in: email + password → Auth.js authorize() loads the staff row, checks locked_until, verifies the argon2id hash, resets/increments failed_login_attempts, sets last_login_at, issues the session.
Lockout: after N (e.g. 5) failures, set locked_until = now() + 15 min. Failed logins are audited.
First login: if must_change_password, force a password change before continuing.
First admin (bootstrap): run scripts/create-admin.ts once — it prompts for name/email/password, hashes the password, and inserts an admin staff row. (Replaces the cloud "invite + promote" step.)
Adding staff: admin creates the account in Admin → Staff with a temporary password and role; the new member sets their own password on first login.
Password reset: offline, so no email link — an admin resets the password in-app (sets a temporary one + must_change_password = true).
MFA (optional/future): TOTP authenticator app for admin.
13. Deployment & Runbook (Windows host PC)
flowchart LR
  Code["App build (next build)"] --> Service["Run as service (NSSM/pm2) on :3000"]
  Service --> Caddy["Caddy HTTPS → :3000"]
  Caddy --> Staff["Clinic PCs (browser, LAN)"]
  Service --> PG[("Local PostgreSQL")]
  Service --> Files["File folder (hard drive)"]
  Task["Task Scheduler (nightly)"] --> Backup["pg_dump + file copy → backup drive"]
Install Node.js LTS and PostgreSQL on the host PC; create database entclinic.
Schema: run db/01_schema.sql then db/02_functions.sql.
Configure .env (AUTH_SECRET, AUTH_URL, DATABASE_URL, FILE_STORAGE_DIR); create the file folder on the chosen drive.
First admin: run scripts/create-admin.ts.
Build & run: npm run build → run next start as a Windows service (NSSM) or via pm2 (auto-start on boot).
HTTPS: install Caddy, reverse-proxy https://clinic.local → http://localhost:3000; trust Caddy's internal certificate on the clinic PCs.
Network: give the host a reserved/static LAN IP; map clinic.local → that IP on client PCs (or your router DNS); allow the port through Windows Firewall (private profile).
Backups: schedule a nightly task — pg_dump the DB + robocopy the files folder to a second/external drive; verify it runs; test a restore.
Encrypt: enable BitLocker on host + backup drives.
Staff: add the rest from Admin → Staff; put an "ENT Clinic" desktop shortcut to https://clinic.local on each PC.
Backup/DR target: nightly RPO; keep ≥ 7 daily copies + a weekly off-site/encrypted copy; quarterly restore test.

14. Compliance Mapping (India DPDP 2023)
Principle	How this design supports it
Data residency / localisation	All data — records, files, logins — on clinic hardware; nothing in any cloud.
Consent & purpose limitation	Consent at registration; data used only for treatment/records.
Security safeguards	HTTPS, argon2id, disk encryption, app-layer RBAC, lockout, audit, backups.
Storage limitation	Defined retention; deletion removes records and files.
Accountability	Audit trail (incl. logins), per-staff accounts, admin controls.
Breach handling	Disk encryption limits exposure if the PC is lost; documented breach process.
Not legal advice — confirm obligations with a qualified advisor.

15. Scalability & Future
Local Postgres + indexes handle tens of thousands of patients comfortably; paginate search/list.
Biggest future upgrade: move from the doctor's PC to a cheap dedicated always-on mini-PC or NAS so availability doesn't depend on one machine.
Optional later: VPN for secure remote access; MFA/2FA; structured audiometry; branded prescription PDF.
Appendix A — Database DDL Reference
Plain PostgreSQL. Run 01_schema.sql then 02_functions.sql. No RLS policies — authorization is enforced in the application server layer (§5). No Auth.js adapter tables — the Credentials+JWT strategy verifies against staff.

A.1 Schema (01_schema.sql)
create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;     -- fuzzy search

-- staff: login identity (email + password) + role + lockout
create table public.staff (
  id                    uuid primary key default gen_random_uuid(),
  email                 text unique not null,         -- login id
  password_hash         text not null,                -- argon2id
  full_name             text not null default '',
  role                  text not null default 'receptionist'
                          check (role in ('admin','doctor','receptionist')),
  is_active             boolean not null default true,
  must_change_password  boolean not null default true,
  failed_login_attempts int not null default 0,
  locked_until          timestamptz,
  last_login_at         timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.reg_counters (
  year int primary key,
  last int not null default 0
);

create table public.patients (
  id                uuid primary key default gen_random_uuid(),
  registration_no   text unique,
  full_name         text not null,
  phone             text,
  sex               text check (sex in ('male','female','other')),
  date_of_birth     date,
  age_years         int,
  address           text,
  guardian_name     text,
  emergency_contact text,
  blood_group       text,
  allergies         text,
  admin_notes       text,
  created_by        uuid references public.staff(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.visits (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references public.patients(id) on delete cascade,
  visit_date      timestamptz not null default now(),
  doctor_id       uuid references public.staff(id),
  chief_complaint text,
  ear_findings    text,
  nose_findings   text,
  throat_findings text,
  other_findings  text,
  diagnosis       text,
  procedure_done  text,
  advice          text,
  follow_up_date  date,
  created_by      uuid references public.staff(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.prescriptions (
  id         uuid primary key default gen_random_uuid(),
  visit_id   uuid not null references public.visits(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  notes      text,
  created_by uuid references public.staff(id),
  created_at timestamptz not null default now()
);

create table public.prescription_items (
  id              uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  drug_name       text not null,
  dosage          text,
  frequency       text,
  duration        text,
  instructions    text,
  sort_order      int not null default 0
);

create table public.patient_files (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references public.patients(id) on delete cascade,
  visit_id     uuid references public.visits(id) on delete set null,
  storage_path text not null,            -- RELATIVE path on the local drive
  file_name    text not null,
  mime_type    text,
  category     text not null default 'other'
                 check (category in ('report','scan','audiometry','prescription','other')),
  file_size    bigint,
  uploaded_by  uuid references public.staff(id),
  created_at   timestamptz not null default now()
);

create table public.audit_log (
  id             bigint generated always as identity primary key,
  actor_staff_id uuid,
  action         text not null,
  entity_type    text,
  entity_id      uuid,
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

create index idx_patients_name_trgm  on public.patients using gin (full_name gin_trgm_ops);
create index idx_patients_phone_trgm on public.patients using gin (phone gin_trgm_ops);
create index idx_visits_patient      on public.visits (patient_id, visit_date desc);
create index idx_files_patient       on public.patient_files (patient_id, created_at desc);
A.2 Functions & triggers (02_functions.sql)
-- updated_at maintenance
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger trg_patients_updated before update on public.patients
  for each row execute function public.set_updated_at();
create trigger trg_visits_updated before update on public.visits
  for each row execute function public.set_updated_at();
create trigger trg_staff_updated before update on public.staff
  for each row execute function public.set_updated_at();

-- ENT-YYYY-NNNN registration number, resets each year, race-safe via upsert
create or replace function public.next_registration_no()
returns text language plpgsql as $$
declare yr int := extract(year from now())::int; n int;
begin
  insert into public.reg_counters(year, last) values (yr, 1)
  on conflict (year) do update set last = public.reg_counters.last + 1
  returning last into n;
  return 'ENT-' || yr || '-' || lpad(n::text, 4, '0');
end; $$;

create or replace function public.patients_set_reg_no()
returns trigger language plpgsql as $$
begin
  if new.registration_no is null or new.registration_no = '' then
    new.registration_no := public.next_registration_no();
  end if;
  return new;
end; $$;

create trigger trg_patients_reg_no before insert on public.patients
  for each row execute function public.patients_set_reg_no();
Authorization note: no RLS, no current_staff_role() helpers. Role checks happen in the Next.js server layer before every query (§5).

End of architecture document. See PRD.md for product scope and requirements.
# Technical Architecture
## ENT Clinic Silchar — Patient Management System

| | |
|---|---|
| **Version** | 1.0 |
| **Last updated** | 2026-05-29 |
| **Stack** | Next.js (App Router, TypeScript) · Clerk · Supabase (Postgres + Storage) · Vercel |
| **Companion doc** | `PRD.md` |

---

## 1. System Overview & Principles

A single-tenant, **staff-only** web application for one clinic. Server-rendered Next.js front end, Clerk for authentication, and Supabase (managed Postgres + object storage) for data and files.

**Design principles**
1. **Security at the data layer** — authorization is enforced by Postgres Row Level Security (RLS), not just the UI. Even a bug in the app cannot leak data the policy forbids.
2. **Least privilege** — every role gets only what it needs; clinical data is gated.
3. **Server-only secrets** — the Supabase service-role key and Clerk secret never reach the browser.
4. **Defense in depth** — middleware + UI gating + server checks + RLS + private storage.
5. **Keep it simple** — managed services, minimal moving parts, suitable for a 2–10 person clinic.

---

## 2. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Server components + server actions keep secrets/logic on the server; great DX. |
| UI | **Tailwind CSS** (+ optional shadcn/ui) | Fast, clean, consistent UI. |
| Auth | **Clerk** | Managed auth, invite-only, MFA, sessions; integrates with Supabase as a third-party auth provider. |
| Database | **Supabase Postgres** | Relational data + powerful RLS for per-row authorization. |
| Files | **Supabase Storage** | Private buckets + signed URLs. |
| Validation | **Zod** | Single source of truth for input validation on the server. |
| Hosting | **Vercel** | First-class Next.js hosting, HTTPS, env management. |
| Region | **Supabase Mumbai (ap-south-1)** | India data residency + low latency. |

---

## 3. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client
      B["Staff Browser<br/>(desktop/tablet)"]
    end
    subgraph Vercel["Vercel — Next.js App"]
      MW["Clerk Middleware<br/>(route protection)"]
      RSC["Server Components<br/>+ Server Actions"]
    end
    subgraph Clerk
      CK["Auth, Sessions,<br/>MFA, Invitations"]
    end
    subgraph Supabase["Supabase (Mumbai)"]
      PG[("Postgres<br/>+ RLS")]
      ST["Storage<br/>(private bucket)"]
    end

    B -->|HTTPS| MW --> RSC
    B -->|sign in| CK
    RSC -->|verify session / getToken| CK
    RSC -->|"query w/ Clerk JWT (anon key)"| PG
    RSC -->|"service role (sync, audit, sign URLs)"| PG
    RSC -->|signed URL| ST
    B -->|"download via signed URL"| ST
```

**Two database access paths:**
- **User client (default)** — anon key + the Clerk session JWT attached as the access token. Every query runs *as the staff member*; RLS decides what's visible.
- **Admin (service-role) client** — bypasses RLS; used **only** server-side for: syncing staff from Clerk, writing the audit log, and signing storage URLs.

---

## 4. Authentication Flow (Clerk)

- **Invite-only.** No public sign-up route is exposed. An admin invites staff by email; Clerk sends the invitation.
- **MFA** available per user; recommended/enforced for admin.
- **Sessions** are managed by Clerk; Next.js middleware protects every route except `/sign-in` and `/api/health`.

```mermaid
sequenceDiagram
    participant B as Staff Browser
    participant N as Next.js (Vercel)
    participant C as Clerk
    participant S as Supabase

    B->>C: Sign in (email + password, optional MFA)
    C-->>B: Session cookie (JWT)
    B->>N: Request page / server action
    N->>C: auth() — verify session, getToken()
    C-->>N: Clerk JWT (claim: sub = user id)
    N->>S: Query with Authorization: Bearer <Clerk JWT> (anon key)
    S->>S: Validate JWT as third-party provider → RLS reads auth.jwt()->>'sub'
    S-->>N: Only rows allowed for this user's role
    N-->>B: Rendered data
```

---

## 5. Authorization Model

Authorization combines **Clerk roles** with **Supabase RLS**.

1. **Role source of truth = Clerk `publicMetadata.role`** (`admin` | `doctor` | `receptionist`). Only an admin can set it.
2. On each load, the app **syncs** the signed-in user into a `staff` table (mirrors `clerk_user_id`, name, email, role) using the service-role client. This makes the role available to the database for RLS.
3. **RLS policies** read the Clerk user id from the JWT (`auth.jwt() ->> 'sub'`), look up the role in `staff`, and allow/deny per the role matrix.

This works because **Clerk is registered as a Supabase third-party auth provider** (the current, supported integration — it replaces the deprecated JWT-template approach). No custom JWT template is required; Supabase validates Clerk-issued tokens directly.

**Why mirror the role into the DB instead of trusting a JWT claim?** It keeps RLS simple and robust, avoids stale claims, and lets the admin deactivate a user instantly (`is_active = false`).

---

## 6. Data Model

```mermaid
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
      text clerk_user_id UK
      text full_name
      text email
      text role "admin|doctor|receptionist"
      boolean is_active
    }
    patients {
      uuid id PK
      text registration_no UK "ENT-2026-0001"
      text full_name
      text phone
      text sex
      date date_of_birth
      int age_years
      text address
      text allergies
    }
    visits {
      uuid id PK
      uuid patient_id FK
      uuid doctor_id FK
      timestamptz visit_date
      text chief_complaint
      text ear_findings
      text nose_findings
      text throat_findings
      text diagnosis
      date follow_up_date
    }
    prescriptions {
      uuid id PK
      uuid visit_id FK
      uuid patient_id FK
      text notes
    }
    prescription_items {
      uuid id PK
      uuid prescription_id FK
      text drug_name
      text dosage
      text frequency
      text duration
    }
    patient_files {
      uuid id PK
      uuid patient_id FK
      uuid visit_id FK
      text storage_path
      text category "report|scan|audiometry|..."
      text mime_type
    }
    audit_log {
      bigint id PK
      text actor_clerk_id
      text action
      text entity_type
      uuid entity_id
    }
```

### 6.1 Tables (summary)
- **staff** — mirror of Clerk users; holds `role` and `is_active` for RLS.
- **patients** — demographics + auto `registration_no` (`ENT-YYYY-NNNN`, per-year counter).
- **visits** — clinical encounters with ENT-structured fields (ear/nose/throat), diagnosis, advice, follow-up.
- **prescriptions / prescription_items** — a prescription per visit; one row per medicine.
- **patient_files** — metadata for files stored in the private bucket (path, category, mime, size, uploader).
- **audit_log** — append-only record of sensitive actions.
- **reg_counters** — internal per-year counter for registration numbers (race-safe via upsert).

> Full DDL is in **Appendix A**. Indexes include trigram (`pg_trgm`) GIN indexes on `patients.full_name` and `patients.phone` to power fast fuzzy search.

---

## 7. Row Level Security (RLS)

RLS is enabled on **every** table (default-deny). Policies call small `SECURITY DEFINER` helper functions:

- `current_staff_role()` → the caller's role (from `staff` via the JWT `sub`).
- `current_staff_id()` → the caller's staff UUID.
- `is_staff()` → is the caller an active staff member?

### 7.1 Role matrix (enforced in the database)

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `staff` | any staff | admin | admin | admin |
| `patients` | all staff | all staff | all staff | admin |
| `visits` | admin, doctor | admin, doctor | admin, doctor | admin |
| `prescriptions` | admin, doctor | admin, doctor | admin, doctor | admin |
| `prescription_items` | admin, doctor | admin, doctor | admin, doctor | admin |
| `patient_files` | all staff | all staff | all staff | admin or uploader |
| `audit_log` | admin | any staff (append) | — | — |
| `reg_counters` | (no policies — only definer funcs / service role) | | | |

This is the **authoritative** enforcement layer. The UI mirrors it for good UX, but even a direct API call cannot bypass it.

---

## 8. File Storage Design

- Single **private** bucket: `patient-files` (never public).
- **Upload** flow: file goes through a server action → validated (type ∈ {JPEG, PNG, WebP, PDF}, size ≤ 15 MB) → stored at a structured path → a `patient_files` row is inserted.
- Suggested object path: `patient/{patient_id}/{yyyy}/{uuid}-{filename}`.
- **View/download** flow: server generates a **short-lived signed URL** (e.g. 60 seconds) on demand; the browser uses it once. No long-lived public links.
- Storage `objects` RLS restricts the bucket to active staff (read/insert/update) with delete limited to admin/uploader, mirroring the table policy.

---

## 9. Application Structure

```
ent-clinic/
├── middleware.ts                 # Clerk route protection (all routes except sign-in/health)
├── next.config.ts                # secure HTTP headers (HSTS, X-Frame-Options, ...)
├── supabase/                     # SQL — run in order
│   ├── 01_schema.sql             # extensions, tables, indexes
│   ├── 02_functions.sql          # reg-number, updated_at, role helpers
│   ├── 03_rls.sql                # default-deny + role-based policies
│   ├── 04_storage.sql            # private bucket + storage policies
│   └── 05_seed.sql               # bootstrap the first admin
└── src/
    ├── app/
    │   ├── sign-in/[[...sign-in]] # Clerk sign-in (no public sign-up)
    │   └── (app)/                 # protected area
    │       ├── dashboard/
    │       ├── patients/          # search + list
    │       │   ├── new/           # registration form
    │       │   └── [id]/          # patient history timeline
    │       │       └── visits/new # new visit + prescription (doctor)
    │       └── admin/staff/       # manage staff (admin)
    ├── actions/                   # server actions (patients, visits, prescriptions, files)
    ├── lib/
    │   ├── supabase/server.ts     # createUserClient (RLS) + createAdminClient (service role)
    │   ├── supabase/client.ts     # browser client bound to Clerk session
    │   ├── auth.ts                # syncStaff, requireStaff, requireRole, can{}
    │   ├── audit.ts               # writeAudit()
    │   └── validators.ts          # Zod schemas
    └── types/db.ts                # row types
```

**Mutations go through Server Actions** (server-only). They: (1) `requireRole(...)`, (2) validate input with Zod, (3) write via the user client (RLS applies), (4) write an audit entry, (5) revalidate the page. This gives layered enforcement and keeps secrets off the client.

---

## 10. Security Architecture (Defense in Depth)

| Layer | Control |
|---|---|
| Network/Transport | HTTPS only; HSTS; secure headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`). |
| Edge | Clerk middleware protects all routes; unauthenticated → sign-in. |
| Application | Server actions check role (`requireRole`) before any write; Zod validation on all inputs. |
| Data | Postgres RLS (default-deny) is the authoritative authorization layer. |
| Storage | Private bucket; short-lived signed URLs; type/size validation. |
| Secrets | Service-role + Clerk secret keys are server-only env vars; never `NEXT_PUBLIC_`. |
| Identity | Invite-only; per-staff accounts; MFA (recommended for admin); instant deactivation via `is_active`. |
| Observability | Append-only audit log of sensitive actions (admin-readable). |

---

## 11. Environment Variables

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | client | Clerk init |
| `CLERK_SECRET_KEY` | **server** | Clerk backend (invitations, metadata) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | client | `/sign-in` |
| `NEXT_PUBLIC_SUPABASE_URL` | client | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client | RLS-bound queries (with Clerk token) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server** | staff sync, audit, signing URLs — **never** exposed |

---

## 12. Audit Logging
Sensitive actions (`patient.create/update/delete`, `visit.create`, `prescription.create`, `file.upload/delete`, `staff.update`) are written to `audit_log` via the service-role client (so they can't be suppressed by RLS). Each entry stores actor (Clerk id + staff id), action, entity type/id, free-form metadata, and timestamp. Admin-only read access.

---

## 13. Deployment Architecture

```mermaid
flowchart TB
    Dev["Developer / GitHub repo"] -->|push| Vercel
    Vercel["Vercel (Next.js, HTTPS, env vars)"] --> Users["Clinic staff"]
    Vercel --> Clerk
    Vercel --> Supabase["Supabase Mumbai\nPostgres + Storage"]
    Supabase --> Backups["Automated daily backups\n(+ PITR on paid tier)"]
```

**Setup order (runbook):**
1. Create Supabase project (region: **Mumbai / ap-south-1**). Run `01→05` SQL.
2. Create Clerk application; disable public sign-up; configure invitations; (optional) enforce MFA for admin.
3. Register **Clerk as a third-party auth provider** in Supabase (Authentication → Sign In/Up → Third-party Auth), and enable the Supabase integration in Clerk.
4. Create the private `patient-files` bucket (done by `04_storage.sql`).
5. Deploy Next.js to Vercel; set all env vars (§11).
6. Invite yourself, sign in, then promote to **admin** (see `05_seed.sql`) and set `publicMetadata.role = "admin"` in Clerk.
7. Invite the rest of the staff and assign roles from **Admin → Staff**.

**Backups/DR:** Supabase automated daily backups; enable Point-in-Time Recovery on a paid tier for tighter RPO. Periodically test a restore.

---

## 14. Compliance Mapping (India DPDP 2023)

| DPDP principle | How the architecture supports it |
|---|---|
| Lawful purpose & consent | Consent captured at registration; data used only for treatment/records. |
| Data minimisation | Only clinically relevant fields collected. |
| Security safeguards | TLS, encryption at rest, RLS, RBAC, private files, audit log. |
| Storage limitation | Defined retention period; deletion path for patient records + files. |
| Accountability | Audit trail; per-staff accounts; admin controls. |
| Data residency | Hosted in India (Mumbai region). |

> Controls are DPDP-aligned but this is **not legal advice** — confirm obligations with a qualified advisor.

---

## 15. Scalability & Future
- Postgres + trigram indexes handle tens of thousands of patients comfortably; add pagination on search/list.
- Modular schema means **appointments, billing, and a patient portal** can be added as new tables/policies without reworking the foundation.
- Audiometry can graduate from "uploaded file" to **structured data** (charts) later.

---

## Appendix A — Database DDL Reference

> Canonical schema + RLS. Run in the Supabase SQL editor in this order: `01_schema → 02_functions → 03_rls → 04_storage → 05_seed`.

### A.1 Schema (`01_schema.sql`) — key tables

```sql
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- staff: mirror of Clerk users; role drives RLS
create table public.staff (
  id            uuid primary key default gen_random_uuid(),
  clerk_user_id text unique not null,
  full_name     text not null default '',
  email         text,
  role          text not null default 'receptionist'
                  check (role in ('admin','doctor','receptionist')),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- patients: demographics + auto registration_no (ENT-YYYY-NNNN)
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

-- visits: ENT-structured clinical encounters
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
  storage_path text not null,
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
  actor_clerk_id text,
  actor_staff_id uuid,
  action         text not null,
  entity_type    text,
  entity_id      uuid,
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

-- fast fuzzy search
create index idx_patients_name_trgm on public.patients using gin (full_name gin_trgm_ops);
create index idx_patients_phone_trgm on public.patients using gin (phone gin_trgm_ops);
create index idx_visits_patient on public.visits (patient_id, visit_date desc);
```

### A.2 Authorization helpers (`02_functions.sql`)

```sql
create or replace function public.current_staff_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.staff
  where clerk_user_id = (auth.jwt() ->> 'sub') and is_active = true
  limit 1;
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff
    where clerk_user_id = (auth.jwt() ->> 'sub') and is_active = true);
$$;
```

### A.3 RLS examples (`03_rls.sql`)

```sql
alter table public.patients enable row level security;
alter table public.visits   enable row level security;

-- patients: all staff can read & register
create policy patients_select on public.patients for select to authenticated
  using (public.current_staff_role() in ('admin','doctor','receptionist'));
create policy patients_insert on public.patients for insert to authenticated
  with check (public.current_staff_role() in ('admin','doctor','receptionist'));

-- visits: clinical — admin + doctor only (reception excluded)
create policy visits_select on public.visits for select to authenticated
  using (public.current_staff_role() in ('admin','doctor'));
create policy visits_write on public.visits for all to authenticated
  using (public.current_staff_role() in ('admin','doctor'))
  with check (public.current_staff_role() in ('admin','doctor'));
```

### A.4 Registration number (`02_functions.sql`)

```sql
-- ENT-YYYY-NNNN, resets each year, race-safe via upsert
create or replace function public.next_registration_no()
returns text language plpgsql as $$
declare yr int := extract(year from now())::int; n int;
begin
  insert into public.reg_counters(year, last) values (yr, 1)
  on conflict (year) do update set last = public.reg_counters.last + 1
  returning last into n;
  return 'ENT-' || yr || '-' || lpad(n::text, 4, '0');
end; $$;
```

---

*End of architecture document. See `PRD.md` for product scope and requirements.*

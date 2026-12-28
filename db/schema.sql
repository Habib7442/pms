-- schema.sql: Core Tables and Indexes for ENT Clinic Silchar PMS

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- 1. staff: mirrors Credentials identity properties and holds verified clinical roles
create table if not exists public.staff (
  id            uuid primary key default gen_random_uuid(),
  clerk_user_id text unique, -- Deprecated (formerly Clerk auth)
  full_name     text not null default '',
  email         text,
  role          text not null default 'receptionist'
                  check (role in ('admin', 'doctor', 'receptionist')),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 2. patients: houses demographic metadata
create table if not exists public.patients (
  id                uuid primary key default gen_random_uuid(),
  registration_no   text unique,
  full_name         text not null,
  phone             text,
  sex               text check (sex in ('male', 'female', 'other')),
  date_of_birth     date,
  age_years         int,
  address           text,
  guardian_name     text,
  emergency_contact text,
  blood_group       text,
  allergies         text,
  admin_notes       text,
  created_by        uuid references public.staff(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 3. reg_counters: simple, race-safe counter for sequential calendar-year patient IDs
create table if not exists public.reg_counters (
  year          int primary key,
  last          int not null default 0
);

-- 4. visits: clinical encounter records with dedicated Ear, Nose, Throat text blocks
create table if not exists public.visits (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references public.patients(id) on delete cascade,
  visit_date      timestamptz not null default now(),
  doctor_id       uuid references public.staff(id) on delete set null,
  chief_complaint text,
  ear_findings    text,
  nose_findings   text,
  throat_findings text,
  other_findings  text,
  diagnosis       text,
  procedure_done  text,
  advice          text,
  follow_up_date  date,
  created_by      uuid references public.staff(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 5. prescriptions: links medicine lists to doctor visits
create table if not exists public.prescriptions (
  id         uuid primary key default gen_random_uuid(),
  visit_id   uuid not null references public.visits(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  notes      text,
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. prescription_items: drug items linked directly to prescriptions
create table if not exists public.prescription_items (
  id              uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  drug_name       text not null,
  dosage          text,
  frequency       text,
  duration        text,
  instructions    text,
  sort_order      int not null default 0
);

-- 7. patient_files: private patient files metadata
create table if not exists public.patient_files (
  id           uuid primary key default gen_random_uuid(),
  patient_id   uuid not null references public.patients(id) on delete cascade,
  visit_id     uuid references public.visits(id) on delete set null,
  storage_path text not null,
  file_name    text not null,
  mime_type    text,
  category     text not null default 'other'
                 check (category in ('report', 'scan', 'audiometry', 'prescription', 'observation', 'other')),
  file_size    bigint,
  uploaded_by  uuid references public.staff(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- Bring databases created before the 'observation' category up to date
alter table public.patient_files drop constraint if exists patient_files_category_check;
alter table public.patient_files add constraint patient_files_category_check
  check (category in ('report', 'scan', 'audiometry', 'prescription', 'observation', 'other'));

-- 8. audit_log: append-only security logs
create table if not exists public.audit_log (
  id             bigint generated always as identity primary key,
  actor_staff_id uuid references public.staff(id) on delete set null,
  action         text not null,
  entity_type    text,
  entity_id      uuid,
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);

-- Trigram GIN indexes for fast fuzzy search by name and phone
create index if not exists idx_patients_name_trgm on public.patients using gin (full_name gin_trgm_ops);
create index if not exists idx_patients_phone_trgm on public.patients using gin (phone gin_trgm_ops);

-- Chronological indexes on visits for rapid history timelines
create index if not exists idx_visits_patient on public.visits (patient_id, visit_date desc);

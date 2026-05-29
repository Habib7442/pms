-- 03_rls.sql: Strict Postgres Row Level Security (RLS) Policies

-- Enable Row Level Security (RLS) across every single schema table
alter table public.staff enable row level security;
alter table public.patients enable row level security;
alter table public.reg_counters enable row level security;
alter table public.visits enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.patient_files enable row level security;
alter table public.audit_log enable row level security;


-- =====================================================================
-- 1. STAFF RLS POLICIES
-- =====================================================================

create policy staff_select_policy on public.staff
  for select to authenticated
  using (public.is_staff());

create policy staff_all_admin_policy on public.staff
  for all to authenticated
  using (public.current_staff_role() = 'admin')
  with check (public.current_staff_role() = 'admin');


-- =====================================================================
-- 2. PATIENTS RLS POLICIES
-- =====================================================================

create policy patients_select_policy on public.patients
  for select to authenticated
  using (public.is_staff());

create policy patients_insert_policy on public.patients
  for insert to authenticated
  with check (public.is_staff());

create policy patients_update_policy on public.patients
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy patients_delete_admin_policy on public.patients
  for delete to authenticated
  using (public.current_staff_role() = 'admin');


-- =====================================================================
-- 3. REG_COUNTERS RLS POLICIES
-- =====================================================================
-- default-deny covers reg_counters. 
-- Only security definer trigger/functions or the service-role client can touch it.
-- No explicit client policies are declared, which is highly secure.


-- =====================================================================
-- 4. VISITS RLS POLICIES (Clinical notes - Doctors and Admins only)
-- =====================================================================

create policy visits_select_policy on public.visits
  for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'));

create policy visits_insert_policy on public.visits
  for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy visits_update_policy on public.visits
  for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'))
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy visits_delete_admin_policy on public.visits
  for delete to authenticated
  using (public.current_staff_role() = 'admin');


-- =====================================================================
-- 5. PRESCRIPTIONS RLS POLICIES (Clinical items - Doctors and Admins only)
-- =====================================================================

create policy rx_select_policy on public.prescriptions
  for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_insert_policy on public.prescriptions
  for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_update_policy on public.prescriptions
  for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'))
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_delete_admin_policy on public.prescriptions
  for delete to authenticated
  using (public.current_staff_role() = 'admin');


-- =====================================================================
-- 6. PRESCRIPTION_ITEMS RLS POLICIES (Doctors and Admins only)
-- =====================================================================

create policy rx_item_select_policy on public.prescription_items
  for select to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_item_insert_policy on public.prescription_items
  for insert to authenticated
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_item_update_policy on public.prescription_items
  for update to authenticated
  using (public.current_staff_role() in ('admin', 'doctor'))
  with check (public.current_staff_role() in ('admin', 'doctor'));

create policy rx_item_delete_admin_policy on public.prescription_items
  for delete to authenticated
  using (public.current_staff_role() = 'admin');


-- =====================================================================
-- 7. PATIENT_FILES RLS POLICIES
-- =====================================================================

create policy files_select_policy on public.patient_files
  for select to authenticated
  using (public.is_staff());

create policy files_insert_policy on public.patient_files
  for insert to authenticated
  with check (public.is_staff());

create policy files_update_policy on public.patient_files
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy files_delete_policy on public.patient_files
  for delete to authenticated
  using (
    public.current_staff_role() = 'admin' or
    uploaded_by = public.current_staff_id()
  );


-- =====================================================================
-- 8. AUDIT_LOG RLS POLICIES (Immutable logs - Admin readable only)
-- =====================================================================

create policy audit_select_admin_policy on public.audit_log
  for select to authenticated
  using (public.current_staff_role() = 'admin');

create policy audit_insert_policy on public.audit_log
  for insert to authenticated
  with check (public.is_staff());

-- Deletes and Updates are completely blocked (no policies declared) to keep logs immutable.

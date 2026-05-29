-- 02_functions.sql: Security Helpers, Counters, and Auto-Timestamp Triggers

-- 1. Helper trigger function to keep updated_at columns synced
create or replace function public.update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- Triggers for tables requiring updated_at updates
create or replace trigger trigger_staff_updated_at
  before update on public.staff
  for each row execute procedure public.update_updated_at_column();

create or replace trigger trigger_patients_updated_at
  before update on public.patients
  for each row execute procedure public.update_updated_at_column();

create or replace trigger trigger_visits_updated_at
  before update on public.visits
  for each row execute procedure public.update_updated_at_column();


-- 2. current_staff_role: looks up active caller's role based on Clerk JWT payload
create or replace function public.current_staff_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.staff
  where clerk_user_id = (auth.jwt() ->> 'sub') and is_active = true
  limit 1;
$$;


-- 3. current_staff_id: looks up active caller's UUID in staff table based on Clerk JWT payload
create or replace function public.current_staff_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.staff
  where clerk_user_id = (auth.jwt() ->> 'sub') and is_active = true
  limit 1;
$$;


-- 4. is_staff: checks if the caller is an active, registered clinic staff member
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.staff
    where clerk_user_id = (auth.jwt() ->> 'sub') and is_active = true
  );
$$;


-- 5. next_registration_no: race-safe sequential clinic patient registration number generator
create or replace function public.next_registration_no()
returns text language plpgsql security definer set search_path = public as $$
declare
  yr int := extract(year from now())::int;
  n int;
begin
  -- Upsert year row and safely increment sequential counter under lock
  insert into public.reg_counters (year, last) values (yr, 1)
  on conflict (year) do update set last = public.reg_counters.last + 1
  returning last into n;
  
  -- Return formatted sequential string ENT-YYYY-NNNN
  return 'ENT-' || yr || '-' || lpad(n::text, 4, '0');
end; $$;

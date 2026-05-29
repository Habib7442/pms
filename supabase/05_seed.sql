-- 05_seed.sql: Initial Configurations and Seed Scripts

-- 1. Pre-initialize the registration counter for the current calendar year
insert into public.reg_counters (year, last)
values (extract(year from now())::int, 0)
on conflict (year) do nothing;

-- 2. Bootstrap instruction query to elevate the first user to Admin.
--
-- After inviting yourself and logging in via Clerk, copy your Clerk user ID (e.g., 'user_2z3...')
-- and run this sql block to grant yourself the 'admin' role in the Postgres database:
--
-- insert into public.staff (clerk_user_id, full_name, email, role, is_active)
-- values ('YOUR_CLERK_USER_ID_HERE', 'First Admin Name', 'your_email@example.com', 'admin', true)
-- on conflict (clerk_user_id) do update set role = 'admin', is_active = true;

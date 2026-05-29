-- 04_storage.sql: Private Storage Bucket and Object Security Policies

-- 1. Insert patient-files private bucket into storage buckets registry
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'patient-files',
  'patient-files',
  false, -- private bucket, never publicly accessible
  15728640, -- 15 MB in bytes (15 * 1024 * 1024)
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 15728640,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];


-- 2. Storage objects policies (omitting alter table storage.objects as RLS is active by default and requires owner role to alter)

-- =====================================================================
-- 3. STORAGE.OBJECTS RLS POLICIES FOR PATIENT-FILES BUCKET
-- =====================================================================

-- Allow active clinic staff to select objects inside the private bucket
create policy storage_files_select_policy on storage.objects
  for select to authenticated
  using (
    bucket_id = 'patient-files' and
    public.is_staff()
  );

-- Allow active clinic staff to insert/upload objects into the private bucket
create policy storage_files_insert_policy on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'patient-files' and
    public.is_staff()
  );

-- Allow active clinic staff to update objects inside the private bucket
create policy storage_files_update_policy on storage.objects
  for update to authenticated
  using (
    bucket_id = 'patient-files' and
    public.is_staff()
  )
  with check (
    bucket_id = 'patient-files' and
    public.is_staff()
  );

-- Allow admins or the original owner of the file to delete objects
create policy storage_files_delete_policy on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'patient-files' and
    (
      public.current_staff_role() = 'admin' or
      owner::text = (auth.jwt() ->> 'sub')
    )
  );

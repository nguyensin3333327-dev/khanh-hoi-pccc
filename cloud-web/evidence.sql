-- Apply once after schema.sql, records.sql, inspection-attachments.sql, and enhancements.sql.
-- Test with an isolated Supabase project and verify a restorable backup first.
begin;

alter table public.pccc_inspections
  add column issue_found boolean not null default false,
  add column correction_due_on date,
  add column proposed_action text not null default '' check (length(proposed_action) <= 1000),
  add constraint pccc_inspection_remediation_fields
    check (not issue_found or (correction_due_on is not null and length(trim(proposed_action)) > 0));

create table public.pccc_record_attachments (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.pccc_records(id) on delete restrict,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  object_name text not null unique check (length(object_name) between 1 and 250),
  created_at timestamptz not null default now(),
  constraint pccc_record_attachment_path_matches
    check (split_part(object_name, '/', 1) = 'records'
      and split_part(object_name, '/', 2) = uploaded_by::text
      and split_part(object_name, '/', 3) = record_id::text
      and split_part(object_name, '/', 4) <> ''
      and split_part(object_name, '/', 5) = '')
);

alter table public.pccc_record_attachments enable row level security;
revoke all on public.pccc_record_attachments from public, anon, authenticated;
grant select, insert on public.pccc_record_attachments to authenticated;

create policy "record_attachments_read" on public.pccc_record_attachments for select to authenticated
using (
  public.pccc_role() = 'admin' or
  (public.pccc_role() = 'owner' and exists (
    select 1 from public.pccc_records r
    where r.id = record_id and r.facility_id = public.pccc_own_facility()
  ))
);

create policy "record_attachments_insert" on public.pccc_record_attachments for insert to authenticated
with check (
  uploaded_by = auth.uid()
  and (
    public.pccc_role() = 'admin'
    or (public.pccc_role() = 'owner' and exists (
      select 1 from public.pccc_records r
      where r.id = record_id and r.facility_id = public.pccc_own_facility()
    ))
  )
);

create policy "pccc_record_photos_read" on storage.objects for select to authenticated
using (
  bucket_id = 'pccc-inspection-photos' and split_part(name, '/', 1) = 'records' and (
    public.pccc_role() = 'admin' or
    (public.pccc_role() = 'owner' and exists (
      select 1 from public.pccc_records r
      where r.id::text = split_part(objects.name, '/', 3)
        and r.facility_id = public.pccc_own_facility()
    ))
  )
);

create policy "pccc_record_photos_upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'pccc-inspection-photos'
  and split_part(name, '/', 1) = 'records'
  and split_part(name, '/', 2) = auth.uid()::text
  and split_part(name, '/', 3) <> ''
  and split_part(name, '/', 4) <> ''
  and split_part(name, '/', 5) = ''
  and (
    public.pccc_role() = 'admin'
    or (public.pccc_role() = 'owner' and exists (
      select 1 from public.pccc_records r
      where r.id::text = split_part(objects.name, '/', 3)
        and r.facility_id = public.pccc_own_facility()
    ))
  )
);

commit;

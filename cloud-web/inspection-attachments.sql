-- Apply once after schema.sql on a separate approved Supabase test project first.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pccc-inspection-photos', 'pccc-inspection-photos', false, 5242880, array['image/jpeg', 'image/png']);

create table public.pccc_inspection_attachments (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.pccc_inspections(id) on delete restrict,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  object_name text not null unique,
  created_at timestamptz not null default now(),
  check (length(object_name) between 1 and 200)
);

alter table public.pccc_inspection_attachments enable row level security;
revoke all on public.pccc_inspection_attachments from public, anon, authenticated;
grant select, insert on public.pccc_inspection_attachments to authenticated;

create policy "inspection_attachments_read" on public.pccc_inspection_attachments for select to authenticated
using (
  public.pccc_role() = 'admin' or
  (public.pccc_role() = 'officer' and uploaded_by = auth.uid() and exists (
    select 1 from public.pccc_inspections i
    where i.id = inspection_id and i.officer_id = auth.uid()
  ))
);
create policy "inspection_attachments_insert" on public.pccc_inspection_attachments for insert to authenticated
with check (
  public.pccc_role() = 'officer' and uploaded_by = auth.uid()
  and split_part(object_name, '/', 1) = auth.uid()::text
  and split_part(object_name, '/', 2) = inspection_id::text
  and split_part(object_name, '/', 3) <> ''
  and split_part(object_name, '/', 4) = ''
  and exists (select 1 from public.pccc_inspections i where i.id = inspection_id and i.officer_id = auth.uid())
);

create policy "pccc_inspection_photos_read" on storage.objects for select to authenticated
using (
  bucket_id = 'pccc-inspection-photos' and (
    public.pccc_role() = 'admin' or
    (public.pccc_role() = 'officer' and split_part(name, '/', 1) = auth.uid()::text and exists (
      select 1 from public.pccc_inspections i
      where i.id::text = split_part(name, '/', 2) and i.officer_id = auth.uid()
    ))
  )
);
create policy "pccc_inspection_photos_upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'pccc-inspection-photos' and public.pccc_role() = 'officer'
  and split_part(name, '/', 1) = auth.uid()::text
  and split_part(name, '/', 3) <> '' and split_part(name, '/', 4) = ''
  and exists (select 1 from public.pccc_inspections i
    where i.id::text = split_part(name, '/', 2) and i.officer_id = auth.uid())
);

commit;

-- Apply once after schema.sql, on a separate approved test project first.
-- Do not apply to a live project without review and a verified backup.
begin;

create table public.pccc_hydrants (
  id uuid primary key default gen_random_uuid(),
  address text not null check (length(trim(address)) between 1 and 500),
  status text not null default 'unknown' check (status in ('unknown', 'working', 'not_working')),
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);

alter table public.pccc_hydrants enable row level security;
revoke all on public.pccc_hydrants from public, anon, authenticated;
grant select, insert, update, delete on public.pccc_hydrants to authenticated;

create policy "hydrants_admin_select" on public.pccc_hydrants for select to authenticated
using (public.pccc_role() = 'admin');
create policy "hydrants_admin_insert" on public.pccc_hydrants for insert to authenticated
with check (public.pccc_role() = 'admin');
create policy "hydrants_admin_update" on public.pccc_hydrants for update to authenticated
using (public.pccc_role() = 'admin') with check (public.pccc_role() = 'admin');
create policy "hydrants_admin_delete" on public.pccc_hydrants for delete to authenticated
using (public.pccc_role() = 'admin');

commit;

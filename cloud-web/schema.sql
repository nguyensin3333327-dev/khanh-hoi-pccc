-- Apply once to a dedicated Supabase project in SQL Editor.
-- Do not apply to the existing security-management project.
begin;

create table public.pccc_facilities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 200),
  owner_name text not null default '',
  facility_type text not null default '',
  address text not null check (length(trim(address)) between 1 and 500),
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table public.pccc_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'pending' check (role in ('pending', 'admin', 'owner', 'officer')),
  active boolean not null default false,
  facility_id uuid references public.pccc_facilities(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint owner_has_facility check (not active or role <> 'owner' or facility_id is not null)
);

create table public.pccc_records (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.pccc_facilities(id) on delete cascade,
  kind text not null check (kind in ('device', 'document', 'employee', 'team')),
  name text not null check (length(trim(name)) between 1 and 250),
  details text not null default '',
  expires_on date,
  created_at timestamptz not null default now()
);

create table public.pccc_inspections (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.pccc_facilities(id) on delete restrict,
  officer_id uuid not null references auth.users(id) on delete restrict,
  inspection_date date not null,
  result text not null default '',
  created_at timestamptz not null default now()
);

create table public.pccc_reports (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.pccc_facilities(id) on delete restrict,
  reporter_id uuid not null references auth.users(id) on delete restrict,
  description text not null check (length(trim(description)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create function public.pccc_create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.pccc_profiles (user_id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data->>'full_name', ''), 200));
  return new;
end;
$$;

create trigger pccc_profile_after_signup after insert on auth.users
for each row execute function public.pccc_create_profile();

-- Create a pending profile for Auth users created before this migration.
insert into public.pccc_profiles (user_id, email, full_name)
select id, coalesce(email, ''), left(coalesce(raw_user_meta_data->>'full_name', ''), 200) from auth.users
on conflict (user_id) do nothing;

create function public.pccc_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.pccc_profiles where user_id = auth.uid() and active = true;
$$;

create function public.pccc_own_facility()
returns uuid language sql stable security definer set search_path = '' as $$
  select facility_id from public.pccc_profiles
  where user_id = auth.uid() and active = true and role = 'owner';
$$;

create function public.pccc_facility_directory()
returns table (id uuid, name text, address text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name, f.address from public.pccc_facilities f
  where public.pccc_role() = 'officer';
$$;

revoke all on function public.pccc_create_profile() from public, anon, authenticated;
revoke all on function public.pccc_role() from public, anon;
revoke all on function public.pccc_own_facility() from public, anon;
revoke all on function public.pccc_facility_directory() from public, anon;
grant execute on function public.pccc_role(), public.pccc_own_facility(), public.pccc_facility_directory() to authenticated;

alter table public.pccc_profiles enable row level security;
alter table public.pccc_facilities enable row level security;
alter table public.pccc_records enable row level security;
alter table public.pccc_inspections enable row level security;
alter table public.pccc_reports enable row level security;

revoke all on public.pccc_profiles, public.pccc_facilities, public.pccc_records,
  public.pccc_inspections, public.pccc_reports from anon, authenticated;
grant select on public.pccc_profiles to authenticated;
grant update (role, active, facility_id) on public.pccc_profiles to authenticated;
grant select, insert, update, delete on public.pccc_facilities, public.pccc_records to authenticated;
grant select, insert, update on public.pccc_inspections to authenticated;
grant select, insert on public.pccc_reports to authenticated;

create policy "profiles_read" on public.pccc_profiles for select to authenticated
using (user_id = auth.uid() or public.pccc_role() = 'admin');
create policy "profiles_admin_update" on public.pccc_profiles for update to authenticated
using (public.pccc_role() = 'admin' and user_id <> auth.uid())
with check (public.pccc_role() = 'admin' and user_id <> auth.uid());

create policy "facilities_read" on public.pccc_facilities for select to authenticated
using (public.pccc_role() = 'admin' or id = public.pccc_own_facility());
create policy "facilities_admin_insert" on public.pccc_facilities for insert to authenticated
with check (public.pccc_role() = 'admin');
create policy "facilities_admin_update" on public.pccc_facilities for update to authenticated
using (public.pccc_role() = 'admin') with check (public.pccc_role() = 'admin');
create policy "facilities_admin_delete" on public.pccc_facilities for delete to authenticated
using (public.pccc_role() = 'admin');

create policy "records_read" on public.pccc_records for select to authenticated
using (public.pccc_role() = 'admin' or facility_id = public.pccc_own_facility());
create policy "records_insert" on public.pccc_records for insert to authenticated
with check (public.pccc_role() = 'admin' or facility_id = public.pccc_own_facility());
create policy "records_update" on public.pccc_records for update to authenticated
using (public.pccc_role() = 'admin' or facility_id = public.pccc_own_facility())
with check (public.pccc_role() = 'admin' or facility_id = public.pccc_own_facility());
create policy "records_delete" on public.pccc_records for delete to authenticated
using (public.pccc_role() = 'admin' or facility_id = public.pccc_own_facility());

create policy "inspections_read" on public.pccc_inspections for select to authenticated
using (public.pccc_role() = 'admin' or (public.pccc_role() = 'officer' and officer_id = auth.uid()));
create policy "inspections_officer_insert" on public.pccc_inspections for insert to authenticated
with check (public.pccc_role() = 'officer' and officer_id = auth.uid());
create policy "inspections_officer_update" on public.pccc_inspections for update to authenticated
using (public.pccc_role() = 'officer' and officer_id = auth.uid())
with check (public.pccc_role() = 'officer' and officer_id = auth.uid());

create policy "reports_read" on public.pccc_reports for select to authenticated
using (
  public.pccc_role() = 'admin'
  or (public.pccc_role() = 'owner' and facility_id = public.pccc_own_facility())
  or (public.pccc_role() = 'officer' and reporter_id = auth.uid())
);
create policy "reports_insert" on public.pccc_reports for insert to authenticated
with check (
  reporter_id = auth.uid()
  and (public.pccc_role() in ('admin', 'officer') or facility_id = public.pccc_own_facility())
);

commit;

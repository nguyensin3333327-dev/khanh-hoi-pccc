-- Apply once after schema.sql on a separate approved test project first.
begin;

create table public.pccc_fire_points (
  id uuid primary key default gen_random_uuid(),
  address text not null check (length(trim(address)) between 1 and 500),
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create table public.pccc_fire_point_equipment (
  id uuid primary key default gen_random_uuid(),
  point_id uuid not null references public.pccc_fire_points(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 250),
  quantity integer check (quantity between 0 and 1000000),
  expires_on date,
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index pccc_fire_equipment_point_idx on public.pccc_fire_point_equipment(point_id);

create table public.pccc_neighborhood_team (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  birth_year integer check (birth_year between 1900 and 2100),
  phone text not null default '' check (length(phone) <= 40),
  address text not null default '' check (length(address) <= 500),
  position text not null default '' check (length(position) <= 200),
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create table public.pccc_police_contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  area text not null default '' check (length(area) <= 500),
  phone text not null default '' check (length(phone) <= 40),
  created_at timestamptz not null default now()
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['pccc_fire_points', 'pccc_fire_point_equipment', 'pccc_neighborhood_team', 'pccc_police_contacts']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    execute format('create policy admin_select on public.%I for select to authenticated using (public.pccc_role() = ''admin'')', table_name);
    execute format('create policy admin_insert on public.%I for insert to authenticated with check (public.pccc_role() = ''admin'')', table_name);
    execute format('create policy admin_update on public.%I for update to authenticated using (public.pccc_role() = ''admin'') with check (public.pccc_role() = ''admin'')', table_name);
    execute format('create policy admin_delete on public.%I for delete to authenticated using (public.pccc_role() = ''admin'')', table_name);
  end loop;
end;
$$;

commit;

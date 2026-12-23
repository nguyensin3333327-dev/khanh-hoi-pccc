-- Apply once after schema.sql, records.sql, hydrants.sql, and community.sql.
-- Test this migration against an isolated Supabase project and verify a backup first.
begin;

alter table public.pccc_records
  add column device_type text not null default '' check (length(device_type) <= 100),
  add column document_type text not null default '' check (length(document_type) <= 100),
  add column has_expiry boolean not null default false;

update public.pccc_records
set has_expiry = true
where kind = 'document' and (expires_on is not null or valid_months is not null);

create or replace function public.pccc_calculate_record_expiry()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.kind = 'document' and new.issued_on is not null and new.valid_months is not null then
    new.expires_on := (new.issued_on + pg_catalog.make_interval(months => new.valid_months))::date;
  end if;
  if new.kind = 'document' and (new.expires_on is not null or new.valid_months is not null) then
    new.has_expiry := true;
  end if;
  return new;
end;
$$;
revoke all on function public.pccc_calculate_record_expiry() from public, anon, authenticated;

alter table public.pccc_records
  add constraint pccc_record_expiry_status
    check (kind <> 'document' or
      (has_expiry and expires_on is not null) or
      (not has_expiry and expires_on is null and valid_months is null));

alter table public.pccc_neighborhood_team
  add column team_name text not null default 'Tổ liên gia chưa phân nhóm'
    check (length(trim(team_name)) between 1 and 200);

alter table public.pccc_fire_point_equipment
  add column issued_on date,
  add column valid_months integer check (valid_months between 1 and 1200),
  add constraint pccc_fire_point_equipment_validity
    check (valid_months is null or issued_on is not null);

create table public.pccc_public_fire_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 200),
  address text not null check (length(trim(address)) between 1 and 500),
  leader_name text not null default '' check (length(leader_name) <= 200),
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create table public.pccc_public_fire_team_equipment (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.pccc_public_fire_teams(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 250),
  quantity integer check (quantity between 0 and 1000000),
  issued_on date,
  valid_months integer check (valid_months between 1 and 1200),
  expires_on date,
  notes text not null default '' check (length(notes) <= 1000),
  created_at timestamptz not null default now(),
  constraint pccc_public_fire_team_equipment_validity
    check (valid_months is null or issued_on is not null)
);

create index pccc_public_fire_team_equipment_team_idx
  on public.pccc_public_fire_team_equipment(team_id);

create function public.pccc_calculate_community_equipment_expiry()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.issued_on is not null and new.valid_months is not null then
    new.expires_on := (new.issued_on + pg_catalog.make_interval(months => new.valid_months))::date;
  end if;
  return new;
end;
$$;
revoke all on function public.pccc_calculate_community_equipment_expiry() from public, anon, authenticated;

create trigger pccc_fire_point_equipment_expiry
before insert or update on public.pccc_fire_point_equipment
for each row execute function public.pccc_calculate_community_equipment_expiry();

create trigger pccc_public_fire_team_equipment_expiry
before insert or update on public.pccc_public_fire_team_equipment
for each row execute function public.pccc_calculate_community_equipment_expiry();

do $$
declare
  table_name text;
begin
  foreach table_name in array array['pccc_public_fire_teams', 'pccc_public_fire_team_equipment']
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

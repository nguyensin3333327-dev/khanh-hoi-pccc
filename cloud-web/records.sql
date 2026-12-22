-- Apply once after schema.sql on a separate approved test project first.
begin;

alter table public.pccc_records
  add column quantity integer check (quantity between 0 and 1000000),
  add column issued_on date,
  add column valid_months integer check (valid_months between 1 and 1200),
  add constraint pccc_record_validity_fields
    check (valid_months is null or (kind = 'document' and issued_on is not null));

create function public.pccc_calculate_record_expiry()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.kind = 'document' and new.issued_on is not null and new.valid_months is not null then
    new.expires_on := (new.issued_on + pg_catalog.make_interval(months => new.valid_months))::date;
  end if;
  return new;
end;
$$;
revoke all on function public.pccc_calculate_record_expiry() from public, anon, authenticated;

create trigger pccc_record_expiry_before_write before insert or update on public.pccc_records
for each row execute function public.pccc_calculate_record_expiry();

alter table public.pccc_reports
  add column category text not null default '' check (length(category) <= 200),
  add column location text not null default '' check (length(location) <= 500),
  add column occurred_on date,
  add column outcome text not null default '' check (length(outcome) <= 1000);

commit;

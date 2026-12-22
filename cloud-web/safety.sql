-- Apply once after schema.sql on a separate approved test project first.
begin;

alter table public.pccc_facilities
  add column safety_status text not null default 'unknown'
    check (safety_status in ('unknown', 'safe', 'warning', 'unsafe')),
  add column safety_assessed_on date;

commit;

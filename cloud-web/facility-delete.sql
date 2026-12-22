-- Apply after schema.sql. Existing linked records and accounts are preserved.
begin;

alter table public.pccc_profiles
  drop constraint pccc_profiles_facility_id_fkey,
  add constraint pccc_profiles_facility_id_fkey foreign key (facility_id)
    references public.pccc_facilities(id) on delete restrict;

alter table public.pccc_records
  drop constraint pccc_records_facility_id_fkey,
  add constraint pccc_records_facility_id_fkey foreign key (facility_id)
    references public.pccc_facilities(id) on delete restrict;

create or replace function public.pccc_delete_empty_facility(p_facility_id uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  deleted_id uuid;
begin
  if public.pccc_role() is distinct from 'admin' then
    raise exception 'Chỉ quản trị viên đang hoạt động được xóa cơ sở.' using errcode = '42501';
  end if;

  delete from public.pccc_facilities
  where id = p_facility_id
  returning id into deleted_id;

  if deleted_id is null then
    raise exception 'Không tìm thấy cơ sở. Hãy tải lại dữ liệu.';
  end if;
  return deleted_id;
end;
$$;

revoke all on function public.pccc_delete_empty_facility(uuid) from public, anon;
grant execute on function public.pccc_delete_empty_facility(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;

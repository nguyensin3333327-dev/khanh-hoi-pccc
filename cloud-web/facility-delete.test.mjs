import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("facility deletion preserves every type of linked data and is limited to active admins", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
  `);
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("./facility-delete.sql", import.meta.url), "utf8"));
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    owner: "10000000-0000-4000-8000-000000000002",
    inactive: "10000000-0000-4000-8000-000000000003",
    empty: "20000000-0000-4000-8000-000000000001",
    record: "20000000-0000-4000-8000-000000000002",
    account: "20000000-0000-4000-8000-000000000003",
    inspection: "20000000-0000-4000-8000-000000000004",
    report: "20000000-0000-4000-8000-000000000005"
  };
  for (const id of [ids.admin, ids.owner, ids.inactive]) {
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'test@example.invalid', '{}')", [id]);
  }
  for (const id of [ids.empty, ids.record, ids.account, ids.inspection, ids.report]) {
    await db.query("insert into public.pccc_facilities (id, name, address) values ($1, 'Cơ sở', 'Địa chỉ')", [id]);
  }
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'admin', active = false where user_id = $1", [ids.inactive]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $1 where user_id = $2", [ids.account, ids.owner]);
  await db.query("insert into public.pccc_records (facility_id, kind, name) values ($1, 'device', 'Bình')", [ids.record]);
  await db.query("insert into public.pccc_inspections (facility_id, officer_id, inspection_date) values ($1, $2, '2026-01-01')", [ids.inspection, ids.admin]);
  await db.query("insert into public.pccc_reports (facility_id, reporter_id, description) values ($1, $2, 'Sự cố')", [ids.report, ids.admin]);
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  for (const id of [ids.owner, ids.inactive]) {
    await as(id);
    await assert.rejects(db.query("select public.pccc_delete_empty_facility($1)", [ids.empty]), /quản trị viên/);
  }
  await as(ids.admin);
  for (const id of [ids.record, ids.account, ids.inspection, ids.report]) {
    await assert.rejects(db.query("select public.pccc_delete_empty_facility($1)", [id]), /foreign key/i);
    await assert.rejects(db.query("delete from public.pccc_facilities where id = $1", [id]), /foreign key/i);
  }
  const deleted = await db.query("select public.pccc_delete_empty_facility($1) as id", [ids.empty]);
  assert.equal(deleted.rows[0].id, ids.empty);
  await assert.rejects(db.query("select public.pccc_delete_empty_facility($1)", [ids.empty]), /Không tìm thấy/);
  assert.equal((await db.query("select count(*)::int as count from public.pccc_facilities")).rows[0].count, 4);
  assert.equal((await db.query("select count(*)::int as count from public.pccc_records")).rows[0].count, 1);
  assert.equal((await db.query("select facility_id from public.pccc_profiles where user_id = $1", [ids.owner])).rows[0].facility_id, ids.account);
});

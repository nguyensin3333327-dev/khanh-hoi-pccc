import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("RLS denies pending and cross-facility access", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    ownerA: "10000000-0000-4000-8000-000000000002",
    ownerB: "10000000-0000-4000-8000-000000000003",
    officer: "10000000-0000-4000-8000-000000000004",
    pending: "10000000-0000-4000-8000-000000000005",
    facilityA: "20000000-0000-4000-8000-000000000001",
    facilityB: "20000000-0000-4000-8000-000000000002"
  };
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
  for (const [name, id] of Object.entries(ids).filter(([name]) => !name.startsWith("facility"))) {
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{}')", [id, `${name}@example.invalid`]);
  }
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  const newUser = "10000000-0000-4000-8000-000000000006";
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'new@example.invalid', '{\"role\":\"admin\"}')", [newUser]);
  const newProfile = await db.query("select role, active from public.pccc_profiles where user_id = $1", [newUser]);
  assert.deepEqual(newProfile.rows, [{ role: "pending", active: false }]);
  await db.query("insert into public.pccc_facilities (id, name, address, phone) values ($1, 'A', 'A', 'private-A'), ($2, 'B', 'B', 'private-B')", [ids.facilityA, ids.facilityB]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $1 where user_id = $2", [ids.facilityA, ids.ownerA]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $1 where user_id = $2", [ids.facilityB, ids.ownerB]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id = $1", [ids.officer]);
  await db.query("insert into public.pccc_records (facility_id, kind, name) values ($1, 'device', 'A device'), ($2, 'device', 'B device')", [ids.facilityA, ids.facilityB]);

  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }

  await as(ids.pending);
  assert.equal((await db.query("select * from public.pccc_facilities")).rows.length, 0);
  assert.equal((await db.query("select * from public.pccc_records")).rows.length, 0);
  assert.equal((await db.query("update public.pccc_profiles set role = 'admin', active = true returning *")).rows.length, 0);

  await as(ids.ownerA);
  assert.deepEqual((await db.query("select name from public.pccc_facilities")).rows.map((r) => r.name), ["A"]);
  assert.deepEqual((await db.query("select name from public.pccc_records")).rows.map((r) => r.name), ["A device"]);
  await assert.rejects(db.query("insert into public.pccc_records (facility_id, kind, name) values ($1, 'device', 'bad')", [ids.facilityB]), /row-level security/);
  assert.equal((await db.query("delete from public.pccc_records where facility_id = $1 returning *", [ids.facilityB])).rows.length, 0);
  await assert.rejects(db.query("insert into public.pccc_reports (facility_id, reporter_id, description) values ($1, $2, 'bad')", [ids.facilityB, ids.ownerA]), /row-level security/);

  await as(ids.officer);
  assert.equal((await db.query("select * from public.pccc_facilities")).rows.length, 0);
  const directory = await db.query("select * from public.pccc_facility_directory() order by name");
  assert.deepEqual(directory.fields.map((field) => field.name), ["id", "name", "address"]);
  assert.equal(directory.rows.length, 2);
  assert.equal((await db.query("select * from public.pccc_records")).rows.length, 0);
  await assert.rejects(db.query("insert into public.pccc_inspections (facility_id, officer_id, inspection_date) values ($1, $2, current_date)", [ids.facilityA, ids.ownerA]), /row-level security/);
  await db.query("insert into public.pccc_inspections (facility_id, officer_id, inspection_date) values ($1, $2, current_date)", [ids.facilityA, ids.officer]);

  await as(ids.ownerB);
  assert.equal((await db.query("select * from public.pccc_inspections")).rows.length, 0);
  await as(ids.admin);
  assert.equal((await db.query("select * from public.pccc_records")).rows.length, 2);
  assert.equal((await db.query("select * from public.pccc_inspections")).rows.length, 1);
  await assert.rejects(db.query("update public.pccc_profiles set email = 'changed@example.invalid' where user_id = $1", [ids.pending]), /permission denied/);
  assert.equal((await db.query("update public.pccc_profiles set role = 'admin' where user_id = $1 returning *", [ids.pending])).rows.length, 1);
  assert.equal((await db.query("update public.pccc_profiles set active = false where user_id = $1 returning *", [ids.admin])).rows.length, 0);
});

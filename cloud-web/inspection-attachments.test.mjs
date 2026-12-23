import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("inspection photos are associated with the registering officer and private bucket", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated;
    grant select, insert on storage.objects to authenticated;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant execute on function auth.uid() to authenticated;
  `);
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("./inspection-attachments.sql", import.meta.url), "utf8"));
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    officerA: "10000000-0000-4000-8000-000000000002",
    officerB: "10000000-0000-4000-8000-000000000003",
    facility: "20000000-0000-4000-8000-000000000001",
    inspection: "30000000-0000-4000-8000-000000000001"
  };
  await db.query("insert into auth.users values ($1, 'a@example.invalid', '{}'), ($2, 'b@example.invalid', '{}'), ($3, 'c@example.invalid', '{}')", [ids.admin, ids.officerA, ids.officerB]);
  await db.query("insert into public.pccc_facilities (id, name, address) values ($1, 'A', 'A')", [ids.facility]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id in ($1, $2)", [ids.officerA, ids.officerB]);
  await db.query("insert into public.pccc_inspections (id, facility_id, officer_id, inspection_date) values ($1, $2, $3, current_date)", [ids.inspection, ids.facility, ids.officerA]);
  assert.equal((await db.query("select public from storage.buckets where id = 'pccc-inspection-photos'")).rows[0].public, false);
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  const path = `${ids.officerA}/${ids.inspection}/photo.jpg`;
  await as(ids.officerA);
  await db.query("insert into storage.objects (bucket_id, name) values ('pccc-inspection-photos', $1)", [path]);
  await db.query("insert into public.pccc_inspection_attachments (inspection_id, uploaded_by, object_name) values ($1, $2, $3)", [ids.inspection, ids.officerA, path]);
  await as(ids.officerB);
  assert.equal((await db.query("select * from public.pccc_inspection_attachments")).rows.length, 0);
  assert.equal((await db.query("select * from storage.objects")).rows.length, 0);
  await assert.rejects(db.query("insert into storage.objects (bucket_id, name) values ('pccc-inspection-photos', $1)", [`${ids.officerB}/${ids.inspection}/other.jpg`]), /row-level security/);
  await as(ids.admin);
  assert.equal((await db.query("select * from public.pccc_inspection_attachments")).rows.length, 1);
  assert.equal((await db.query("select * from storage.objects")).rows.length, 1);
});

test("record evidence photos remain private to the owning facility and inspection remediation requires a due date", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated;
    grant select, insert on storage.objects to authenticated;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant execute on function auth.uid() to authenticated;
  `);
  for (const migration of ["schema.sql", "records.sql", "hydrants.sql", "community.sql", "inspection-attachments.sql", "enhancements.sql", "evidence.sql"]) {
    await db.exec(await readFile(new URL(`./${migration}`, import.meta.url), "utf8"));
  }
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    ownerA: "10000000-0000-4000-8000-000000000002",
    ownerB: "10000000-0000-4000-8000-000000000003",
    officer: "10000000-0000-4000-8000-000000000004",
    facilityA: "20000000-0000-4000-8000-000000000001",
    facilityB: "20000000-0000-4000-8000-000000000002",
    inspection: "30000000-0000-4000-8000-000000000001"
  };
  await db.query("insert into auth.users values ($1, 'a@example.invalid', '{}'), ($2, 'b@example.invalid', '{}'), ($3, 'c@example.invalid', '{}'), ($4, 'd@example.invalid', '{}')",
    [ids.admin, ids.ownerA, ids.ownerB, ids.officer]);
  await db.query("insert into public.pccc_facilities (id, name, address) values ($1, 'A', 'A'), ($2, 'B', 'B')", [ids.facilityA, ids.facilityB]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $2 where user_id = $1", [ids.ownerA, ids.facilityA]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $2 where user_id = $1", [ids.ownerB, ids.facilityB]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id = $1", [ids.officer]);
  const recordId = (await db.query(
    "insert into public.pccc_records (facility_id, kind, name) values ($1, 'document', 'PC01') returning id",
    [ids.facilityA]
  )).rows[0].id;
  await db.query("insert into public.pccc_inspections (id, facility_id, officer_id, inspection_date) values ($1, $2, $3, current_date)",
    [ids.inspection, ids.facilityA, ids.officer]);
  await assert.rejects(db.query(
    "update public.pccc_inspections set issue_found = true where id = $1", [ids.inspection]
  ), /check constraint/);
  await db.query(
    "update public.pccc_inspections set issue_found = true, correction_due_on = current_date, proposed_action = 'Khắc phục' where id = $1",
    [ids.inspection]
  );
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  await as(ids.ownerA);
  const path = `records/${ids.ownerA}/${recordId}/photo.jpg`;
  assert.deepEqual((await db.query(
    `select public.pccc_role() as role, public.pccc_own_facility() as facility_id,
      exists (select 1 from public.pccc_records where id = $1 and facility_id = $2) as record_visible,
      split_part($3, '/', 5) = '' as path_valid`,
    [recordId, ids.facilityA, path]
  )).rows[0], {
    role: "owner",
    facility_id: ids.facilityA,
    record_visible: true,
    path_valid: true
  });
  await db.query("insert into storage.objects (bucket_id, name) values ('pccc-inspection-photos', $1)", [path]);
  await db.query("insert into public.pccc_record_attachments (record_id, uploaded_by, object_name) values ($1, $2, $3)",
    [recordId, ids.ownerA, path]);
  assert.equal((await db.query("select * from storage.objects")).rows.length, 1);
  await assert.rejects(db.query(
    "insert into storage.objects (bucket_id, name) values ('pccc-inspection-photos', $1)",
    [`records/${ids.ownerB}/${recordId}/other.jpg`]
  ), /row-level security/);
  await as(ids.ownerB);
  assert.equal((await db.query("select * from public.pccc_record_attachments")).rows.length, 0);
  assert.equal((await db.query("select * from storage.objects")).rows.length, 0);
  await as(ids.admin);
  assert.equal((await db.query("select * from public.pccc_record_attachments")).rows.length, 1);
  assert.equal((await db.query("select * from storage.objects")).rows.length, 1);
});

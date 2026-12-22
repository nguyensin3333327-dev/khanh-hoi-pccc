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

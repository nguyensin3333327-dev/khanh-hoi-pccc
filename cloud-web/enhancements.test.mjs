import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("enhancement migration adds document validity and public team equipment without storing geocoded coordinates", async (t) => {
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
  for (const migration of ["schema.sql", "records.sql", "hydrants.sql", "community.sql", "enhancements.sql"]) {
    await db.exec(await readFile(new URL(`./${migration}`, import.meta.url), "utf8"));
  }
  const admin = "10000000-0000-4000-8000-000000000001";
  await db.query("insert into auth.users values ($1, 'admin@example.invalid', '{}')", [admin]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [admin]);
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [admin]);
  const facility = (await db.query(
    "insert into public.pccc_facilities (name, address) values ('A', '12 X') returning id"
  )).rows[0].id;
  assert.equal((await db.query(
    "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'pccc_facilities' and column_name in ('latitude', 'longitude')"
  )).rows.length, 0);
  const document = (await db.query(
    "insert into public.pccc_records (facility_id, kind, name, document_type, has_expiry, issued_on, valid_months) values ($1, 'document', 'PC01', 'PC01', true, '2024-01-31', 1) returning expires_on::text",
    [facility]
  )).rows[0];
  assert.equal(document.expires_on, "2024-02-29");
  await assert.rejects(db.query(
    "insert into public.pccc_records (facility_id, kind, name, document_type, has_expiry) values ($1, 'document', 'thiếu ngày', 'PC01', true)",
    [facility]
  ), /check constraint/);
  const team = (await db.query(
    "insert into public.pccc_public_fire_teams (name, address) values ('Tổ số 1', '12 X') returning id"
  )).rows[0].id;
  const equipment = (await db.query(
    "insert into public.pccc_public_fire_team_equipment (team_id, name, quantity, issued_on, valid_months) values ($1, 'Bình CO2', 2, '2025-01-31', 12) returning expires_on::text",
    [team]
  )).rows[0];
  assert.equal(equipment.expires_on, "2026-01-31");
  await db.query("insert into public.pccc_neighborhood_team (team_name, full_name) values ('Tổ liên gia số 1', 'Nguyễn Văn A')");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { calculateExpiry } from "./records.js";

test("calculates validity by calendar months, including month-end and leap years", () => {
  assert.equal(calculateExpiry("2024-01-31", 1), "2024-02-29");
  assert.equal(calculateExpiry("2025-01-31", 1), "2025-02-28");
  assert.equal(calculateExpiry("2024-02-29", 12), "2025-02-28");
  assert.equal(calculateExpiry("2025-02-29", 1), null);
  assert.equal(calculateExpiry("2025-01-01", 0), null);
});

test("record migration preserves existing expiry and calculates new document expiry", async (t) => {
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
  `);
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  const facility = "20000000-0000-4000-8000-000000000001";
  await db.query("insert into public.pccc_facilities (id, name, address) values ($1, 'A', 'A')", [facility]);
  await db.query("insert into public.pccc_records (facility_id, kind, name, expires_on) values ($1, 'document', 'old', '2027-01-01')", [facility]);
  await db.exec(await readFile(new URL("./records.sql", import.meta.url), "utf8"));
  assert.equal((await db.query("select expires_on::text from public.pccc_records where name = 'old'")).rows[0].expires_on, "2027-01-01");
  const created = await db.query("insert into public.pccc_records (facility_id, kind, name, issued_on, valid_months, expires_on) values ($1, 'document', 'new', '2024-01-31', 1, '2030-01-01') returning expires_on::text", [facility]);
  assert.equal(created.rows[0].expires_on, "2024-02-29");
  await assert.rejects(db.query("insert into public.pccc_records (facility_id, kind, name, valid_months) values ($1, 'document', 'invalid', 1)", [facility]), /check constraint/);
});

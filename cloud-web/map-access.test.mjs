import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("only admins can change facility addresses; owners and officers see only permitted fields", async (t) => {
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
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    owner: "10000000-0000-4000-8000-000000000002",
    officer: "10000000-0000-4000-8000-000000000003",
    a: "20000000-0000-4000-8000-000000000001",
    b: "20000000-0000-4000-8000-000000000002"
  };
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("./safety.sql", import.meta.url), "utf8"));
  for (const id of [ids.admin, ids.owner, ids.officer]) {
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'test@example.invalid', '{}')", [id]);
  }
  await db.query("insert into public.pccc_facilities (id, name, address, phone) values ($1, 'A', 'address A', 'private'), ($2, 'B', 'address B', 'private')", [ids.a, ids.b]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $1 where user_id = $2", [ids.a, ids.owner]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id = $1", [ids.officer]);
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  await as(ids.owner);
  assert.deepEqual((await db.query("select name from public.pccc_facilities")).rows, [{ name: "A" }]);
  assert.equal((await db.query("select safety_status from public.pccc_facilities")).rows[0].safety_status, "unknown");
  assert.equal((await db.query("update public.pccc_facilities set address = 'bad' where id = $1 returning id", [ids.a])).rows.length, 0);
  assert.equal((await db.query("update public.pccc_facilities set safety_status = 'safe' returning id")).rows.length, 0);
  await as(ids.officer);
  assert.equal((await db.query("select * from public.pccc_facilities")).rows.length, 0);
  const directory = await db.query("select * from public.pccc_facility_directory()");
  assert.deepEqual(directory.fields.map((field) => field.name), ["id", "name", "address"]);
  await as(ids.admin);
  assert.equal((await db.query("update public.pccc_facilities set address = 'corrected' where id = $1 returning address", [ids.a])).rows[0].address, "corrected");
  assert.equal((await db.query("update public.pccc_facilities set safety_status = 'warning' where id = $1 returning safety_status", [ids.a])).rows[0].safety_status, "warning");
  await assert.rejects(db.query("update public.pccc_facilities set safety_status = 'invented' where id = $1", [ids.a]), /check constraint/);
  await as(ids.owner);
  assert.equal((await db.query("select address from public.pccc_facilities where id = $1", [ids.a])).rows[0].address, "corrected");
});

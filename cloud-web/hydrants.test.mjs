import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { encodeCsv } from "./csv.js";
import { hydrantsCsvRows, parseHydrantsCsv } from "./hydrants.js";

test("imports and exports hydrants without treating an unknown status as working", () => {
  const parsed = parseHydrantsCsv("Địa chỉ;Tình trạng;Ghi chú\n12 Đường X;;\n14 Đường X;Không hoạt động;Hỏng");
  assert.deepEqual(parsed, [
    { address: "12 Đường X", status: "unknown", notes: "" },
    { address: "14 Đường X", status: "not_working", notes: "Hỏng" }
  ]);
  assert.deepEqual(parseHydrantsCsv(encodeCsv(["Địa chỉ", "Tình trạng", "Ghi chú"], hydrantsCsvRows(parsed))), parsed);
  assert.throws(() => parseHydrantsCsv("Địa chỉ,Tình trạng\n12 X,Chưa rõ"), /tình trạng/);
  assert.throws(() => parseHydrantsCsv("Địa chỉ,Tình trạng\n,Còn hoạt động"), /địa chỉ/);
  assert.throws(() => parseHydrantsCsv(`Địa chỉ\n${Array(501).fill("12 X").join("\n")}`), /500 dòng/);
});

test("only active administrators can read or change hydrants", async (t) => {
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
  await db.exec(await readFile(new URL("./hydrants.sql", import.meta.url), "utf8"));
  const ids = {
    admin: "10000000-0000-4000-8000-000000000001",
    owner: "10000000-0000-4000-8000-000000000002",
    officer: "10000000-0000-4000-8000-000000000003",
    pending: "10000000-0000-4000-8000-000000000004",
    inactive: "10000000-0000-4000-8000-000000000005",
    facility: "20000000-0000-4000-8000-000000000001"
  };
  for (const id of [ids.admin, ids.owner, ids.officer, ids.pending, ids.inactive]) {
    await db.query("insert into auth.users values ($1, 'test@example.invalid', '{}')", [id]);
  }
  await db.query("insert into public.pccc_facilities (id, name, address) values ($1, 'A', 'A')", [ids.facility]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [ids.admin]);
  await db.query("update public.pccc_profiles set role = 'admin', active = false where user_id = $1", [ids.inactive]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id = $1", [ids.officer]);
  await db.query("update public.pccc_profiles set role = 'owner', active = true, facility_id = $2 where user_id = $1", [ids.owner, ids.facility]);
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  await as(ids.admin);
  const created = await db.query("insert into public.pccc_hydrants (address) values ('12 X') returning id, status");
  assert.equal(created.rows[0].status, "unknown");
  await assert.rejects(db.query("insert into public.pccc_hydrants (address, status) values ('12 X', 'invalid')"), /check constraint/);
  for (const id of [ids.owner, ids.officer, ids.pending, ids.inactive]) {
    await as(id);
    assert.equal((await db.query("select * from public.pccc_hydrants")).rows.length, 0);
    assert.equal((await db.query("update public.pccc_hydrants set status = 'working' returning id")).rows.length, 0);
    assert.equal((await db.query("delete from public.pccc_hydrants returning id")).rows.length, 0);
    await assert.rejects(db.query("insert into public.pccc_hydrants (address) values ('bad')"), /row-level security/);
  }
  await db.exec("reset role; set role anon;");
  await assert.rejects(db.query("select * from public.pccc_hydrants"), /permission denied/);
  await as(ids.admin);
  assert.equal((await db.query("update public.pccc_hydrants set status = 'working' returning status")).rows[0].status, "working");
  assert.equal((await db.query("delete from public.pccc_hydrants returning id")).rows.length, 1);
});

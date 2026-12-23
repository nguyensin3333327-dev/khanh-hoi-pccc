import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { encodeCsv } from "./csv.js";
import { communityCsv, communityFormFields, parseCommunityCsv } from "./community.js";

test("imports partial teams and preserves Vietnamese text and phone on export", () => {
  const data = parseCommunityCsv("team", "Tên / số tổ liên gia,Họ và tên,Số điện thoại\nTổ liên gia số 1,Nguyễn Văn A,+84912345678", []);
  assert.deepEqual(data, [{ team_name: "Tổ liên gia số 1", full_name: "Nguyễn Văn A", birth_year: null, phone: "+84912345678", address: "", position: "", notes: "" }]);
  const exported = communityCsv("team", data, {});
  assert.deepEqual(parseCommunityCsv("team", encodeCsv(exported.headers, exported.rows), {}), data);
  assert.throws(() => parseCommunityCsv("team", "Tên / số tổ liên gia,Họ và tên,Năm sinh\nTổ 1,A,1899", []), /Năm sinh/);
});

test("maps equipment to a unique public fire point and validates dates and quantities", () => {
  const points = [{ id: "point-1", address: "12 Đường X" }];
  const csv = "Địa chỉ điểm chữa cháy,Tên thiết bị,Số lượng,Ngày hết hạn\n12 Đường X,Bình,2,2028-02-29";
  const data = parseCommunityCsv("equipment", csv, points);
  assert.deepEqual(data, [{ point_id: "point-1", name: "Bình", quantity: 2, issued_on: null, valid_months: null, expires_on: "2028-02-29", notes: "" }]);
  const exported = communityCsv("equipment", data, points);
  assert.deepEqual(parseCommunityCsv("equipment", encodeCsv(exported.headers, exported.rows), points), data);
  assert.throws(() => parseCommunityCsv("equipment", csv, [...points, { id: "point-2", address: "12 Đường X" }]), /bị trùng/);
  assert.throws(() => parseCommunityCsv("equipment", csv.replace("2028-02-29", "2027-02-29"), points), /YYYY-MM-DD/);
  assert.throws(() => communityCsv("equipment", data, []), /Không tìm thấy/);
  assert.throws(() => communityFormFields("equipment", { point_id: "", name: "Bình" }), /chọn điểm/);
});

test("groups community firefighting equipment by a named team and calculates expiry", () => {
  const relations = { fire_teams: [{ id: "team-1", name: "Tổ số 1" }] };
  const data = parseCommunityCsv("fire_team_equipment",
    "Tên / số tổ,Loại thiết bị,Số lượng,Ngày kiểm định / nạp gần nhất,Thời hạn (tháng)\nTổ số 1,Bình CO2,2,2025-01-31,12",
    relations);
  assert.deepEqual(data, [{
    team_id: "team-1", name: "Bình CO2", quantity: 2, issued_on: "2025-01-31",
    valid_months: 12, expires_on: "2026-01-31", notes: ""
  }]);
  const exported = communityCsv("fire_team_equipment", data, relations);
  assert.deepEqual(parseCommunityCsv("fire_team_equipment", encodeCsv(exported.headers, exported.rows), relations), data);
});

test("community data respects role and parent-child constraints", async (t) => {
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
  await db.exec(await readFile(new URL("./community.sql", import.meta.url), "utf8"));
  const admin = "10000000-0000-4000-8000-000000000001";
  const officer = "10000000-0000-4000-8000-000000000002";
  await db.query("insert into auth.users values ($1, 'a@example.invalid', '{}'), ($2, 'b@example.invalid', '{}')", [admin, officer]);
  await db.query("update public.pccc_profiles set role = 'admin', active = true where user_id = $1", [admin]);
  await db.query("update public.pccc_profiles set role = 'officer', active = true where user_id = $1", [officer]);
  async function as(id) {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  }
  await as(admin);
  const point = (await db.query("insert into public.pccc_fire_points (address) values ('12 X') returning id")).rows[0].id;
  await db.query("insert into public.pccc_fire_point_equipment (point_id, name, quantity) values ($1, 'Bình', 2)", [point]);
  await db.query("insert into public.pccc_neighborhood_team (full_name) values ('A')");
  await db.query("insert into public.pccc_police_contacts (full_name) values ('B')");
  await assert.rejects(db.query("delete from public.pccc_fire_points where id = $1", [point]), /foreign key/);
  await as(officer);
  for (const table of ["pccc_fire_points", "pccc_fire_point_equipment", "pccc_neighborhood_team", "pccc_police_contacts"]) {
    assert.equal((await db.query(`select * from public.${table}`)).rows.length, 0);
    assert.equal((await db.query(`delete from public.${table} returning id`)).rows.length, 0);
  }
  await assert.rejects(db.query("insert into public.pccc_police_contacts (full_name) values ('unauthorized')"), /row-level security/);
  await as(admin);
  assert.equal((await db.query("select * from public.pccc_fire_point_equipment")).rows.length, 1);
});

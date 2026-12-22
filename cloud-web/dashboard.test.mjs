import test from "node:test";
import assert from "node:assert/strict";
import { dashboardCard, dashboardCards } from "./dashboard.js";
import { communityPanel } from "./community.js";
import { hydrantsPanel } from "./hydrants.js";

const counts = { facilities: 2, contacts: 1, hydrants: 3, points: 4, equipment: 5, team: 6, officers: 7, reports: 8, inspections: 9, profiles: 10 };
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

test("dashboard counts use loaded data and respect role-specific sections", () => {
  const admin = dashboardCards("admin", counts);
  assert.equal(admin.find((card) => card.id === "hydrants").count, 3);
  assert.equal(admin.find((card) => card.id === "contacts").count, 1);
  assert.equal(admin.find((card) => card.id === "approvals").label, "Quản lý tài khoản");
  assert.equal(admin.find((card) => card.id === "team").count, 6);
  assert.equal(admin.find((card) => card.id === "approvals").count, 10);
  assert.match(dashboardCard(admin.find((card) => card.id === "hydrants")), /3<\/strong>/);
  const owner = dashboardCards("owner", counts).map((card) => card.id);
  assert.deepEqual(owner, ["map", "facilities", "incidents"]);
  const officer = dashboardCards("officer", counts).map((card) => card.id);
  assert.deepEqual(officer, ["map", "facilities", "incidents", "inspections"]);
});

test("hydrant and community entries are initially collapsed and safely display their summaries", () => {
  const hydrant = hydrantsPanel([{ id: "1", address: "Đường <A>", status: "working", notes: "" }], esc);
  assert.match(hydrant, /Danh sách trụ nước \(1\)/);
  assert.match(hydrant, /<details class="item-details" data-remember="hydrant-1">/);
  assert.match(hydrant, /Đường &lt;A&gt;/);
  assert.match(hydrant, /Còn hoạt động/);
  const community = communityPanel("team", [{ id: "2", full_name: "Tên <B>", address: "Khu 1" }], [], esc, esc);
  assert.match(community, /Tổ liên gia PCCC \(1\)/);
  assert.match(community, /<details class="item-details" data-remember="community-team-2">/);
  assert.match(community, /Tên &lt;B&gt;/);
  assert.match(community, /data-form="community-update"/);
});

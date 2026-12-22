import test from "node:test";
import assert from "node:assert/strict";
import { dashboardNavigation } from "./dashboard.js";
import { communityPanel } from "./community.js";
import { hydrantsPanel } from "./hydrants.js";

const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

test("sidebar menu respects role-specific access", () => {
  const adminMenu = dashboardNavigation("admin");
  assert.match(adminMenu, /data-open-page="overview"/);
  assert.match(adminMenu, /data-open-page="approvals"/);
  assert.match(adminMenu, /Quản lý tài khoản/);
  assert.match(adminMenu, /Số điện thoại chủ cơ sở/);
  assert.match(dashboardNavigation("owner"), /data-open-page="incidents"/);
  assert.doesNotMatch(dashboardNavigation("owner"), /data-open-page="approvals"|data-open-page="contacts"/);
  assert.match(dashboardNavigation("officer"), /data-open-page="inspections"/);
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

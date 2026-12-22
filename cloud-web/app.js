import { createClient } from "@supabase/supabase-js";
import { clearFacilityMap, lookupAddress, showFacilityMap } from "./map.js";
import { encodeCsv } from "./csv.js";
import { parseFacilityCsv, parseRecordCsv } from "./csv-import.js";

const client = createClient(
  "https://giijtgbhcfmguubanexf.supabase.co",
  "sb_publishable_NlKfLotV5iqfYVNjfkzjZA_TAfM-ABu"
);
const kinds = { device: "Thiết bị PCCC", document: "Hồ sơ PCCC", employee: "Nhân viên", team: "Đội PCCC cơ sở" };
const roleNames = { admin: "Quản trị phường", owner: "Chủ cơ sở", officer: "Cán bộ kiểm tra", pending: "Chờ duyệt" };
let profile;
let facilities = [];
let records = [];
let inspections = [];
let reports = [];
let profiles = [];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function notify(text) {
  document.getElementById("message").textContent = text;
}
function checked(result) {
  if (result.error) throw result.error;
  return result.data;
}
function showLogin() {
  clearFacilityMap();
  profile = null;
  document.body.classList.add("is-guest");
  document.getElementById("login").hidden = false;
  document.getElementById("dashboard").hidden = true;
  document.getElementById("dashboard").replaceChildren();
  document.getElementById("logout").hidden = true;
}
function facilityOptions(selected = "") {
  return facilities.map((item) => `<option value="${esc(item.id)}"${item.id === selected ? " selected" : ""}>${esc(item.name)} — ${esc(item.address)}</option>`).join("");
}
function roleOptions(selected) {
  return Object.entries(roleNames).map(([id, name]) => `<option value="${id}"${id === selected ? " selected" : ""}>${name}</option>`).join("");
}
function reportPanel() {
  return `<section class="panel"><h2>Ghi nhận sự cố</h2><p>Chỉ ghi dữ liệu. <strong>Không tự gửi báo động, không thông báo người trực hoặc điều động xe.</strong> Khi có cháy, gọi 114.</p>
    ${facilities.length ? `<form data-form="report" class="form-grid"><label>Cơ sở<select name="facility_id" required>${facilityOptions()}</select></label><label>Mô tả sự cố<input name="description" maxlength="1000" required></label><button>Ghi nhận sự cố</button></form>` : "<p>Chưa có cơ sở được phép chọn.</p>"}
    ${reports.map((item) => `<div class="entry"><strong>${esc(item.description)}</strong><small>${esc(facilities.find((facility) => facility.id === item.facility_id)?.name || "Cơ sở")} · ${esc(new Date(item.created_at).toLocaleString("vi-VN"))}</small></div>`).join("")}</section>`;
}
function mapPanel() {
  return `<section class="panel"><h2>Bản đồ số</h2>
    <p>Địa chỉ được gửi tới Geoapify để tìm vị trí khi mở bản đồ. Dấu xám: chưa đánh giá an toàn. Vị trí cần được xác minh thực địa; không dùng để điều động.</p>
    <div id="facility-map" class="facility-map" aria-label="Bản đồ cơ sở"></div>
    <div id="map-status" role="status" aria-live="polite">Đang tải bản đồ...</div>
    <div id="map-locations"></div></section>`;
}
function coordinateFields() {
  return `<label>Vĩ độ (tự động)<input data-latitude readonly></label>
    <label>Kinh độ (tự động)<input data-longitude readonly></label>
    <p class="full" data-coordinate-status aria-live="polite">Nhập địa chỉ rồi chuyển sang ô khác để tìm tọa độ. Kết quả chỉ gần đúng và cần xác minh.</p>`;
}
function csvActions(kind = "", facilityId = "") {
  return `<div class="csv-actions">
    <button type="button" data-export-csv="${kind}">Xuất CSV dùng với Excel</button>
    ${kind ? `<form data-form="records-import" data-kind="${kind}" data-facility="${esc(facilityId)}"><label>Nhập CSV<input type="file" accept=".csv,text/csv" required></label><button>Nhập danh sách</button></form>` : `<form data-form="facility-import"><label>Nhập CSV cơ sở<input type="file" accept=".csv,text/csv" required></label><button>Nhập danh sách</button></form>`}
  </div>`;
}
function recordsPanel(item) {
  const sections = Object.entries(kinds).map(([kind, label]) => `<section class="panel"><h3>${label}</h3>
    ${records.filter((record) => record.facility_id === item.id && record.kind === kind).map((record) => `<div class="entry"><strong>${esc(record.name)}</strong><small>${esc(record.details)} ${record.expires_on ? `· Hạn: ${esc(record.expires_on)}` : ""}</small><button class="danger" type="button" data-delete-record="${esc(record.id)}">Xóa</button></div>`).join("")}
    <form data-form="record" data-facility="${esc(item.id)}" data-kind="${kind}"><label>Tên / nội dung<input name="name" maxlength="250" required></label><label>Chi tiết<input name="details" maxlength="1000"></label><label>Ngày hết hạn (nếu có)<input name="expires_on" type="date"></label><button>Thêm</button></form>
    ${profile.role === "admin" ? csvActions(kind, item.id) : ""}</section>`).join("");
  return `<h2>${esc(item.name)}</h2><p>${esc(item.address)} · ${esc(item.facility_type || "Chưa có loại hình")} · ${esc(item.owner_name || "Chưa có chủ cơ sở")}</p><div class="grid">${sections}</div>`;
}
function inspectionsPanel() {
  return `<section class="panel"><h2>Kiểm tra PCCC</h2><p>Chưa hỗ trợ mẫu biên bản chính thức hoặc tải ảnh.</p>
    ${profile.role === "officer" && facilities.length ? `<form data-form="inspection" class="form-grid"><label>Cơ sở<select name="facility_id" required>${facilityOptions()}</select></label><label>Ngày kiểm tra<input name="inspection_date" type="date" required></label><button>Đăng ký kiểm tra</button></form>` : ""}
    ${inspections.map((item) => `<div class="entry"><strong>${esc(facilities.find((facility) => facility.id === item.facility_id)?.name || "Cơ sở")} · ${esc(item.inspection_date)}</strong><small>Kết quả: ${esc(item.result || "Chưa cập nhật")}</small>${profile.role === "officer" ? `<form data-form="inspection-result" data-id="${esc(item.id)}"><label>Kết quả<input name="result" maxlength="1000" required></label><button>Cập nhật kết quả</button></form>` : ""}</div>`).join("")}</section>`;
}
function adminPanel() {
  return `<section class="panel"><h2>Danh sách cơ sở</h2>${csvActions()}</section><section class="panel"><h2>Thêm cơ sở</h2><form data-form="facility" class="form-grid">
    <label>Tên cơ sở<input name="name" maxlength="200" required></label><label>Loại hình<input name="facility_type" maxlength="200"></label><label>Chủ cơ sở<input name="owner_name" maxlength="200"></label><label>Số điện thoại<input name="phone" type="tel" maxlength="40"></label><label class="full">Địa chỉ<input name="address" data-coordinate-address maxlength="500" required></label>${coordinateFields()}<button>Thêm cơ sở</button></form></section>
    <section class="panel"><h2>Sửa địa chỉ cơ sở</h2><p>Sau khi lưu, bản đồ sẽ tìm lại vị trí từ địa chỉ mới.</p>
    ${facilities.map((item) => `<form data-form="facility-address" data-id="${esc(item.id)}" class="entry"><strong>${esc(item.name)}</strong><label>Địa chỉ<input name="address" data-coordinate-address maxlength="500" required value="${esc(item.address)}"></label>${coordinateFields()}<button>Lưu địa chỉ</button></form>`).join("")}</section>
    <section class="panel"><h2>Phê duyệt và phân quyền</h2><p>Chủ cơ sở cần được gán đúng cơ sở. Hãy xác minh danh tính trước khi duyệt.</p>
    ${profiles.filter((item) => item.user_id !== profile.user_id).map((item) => `<div class="entry"><strong>${esc(item.full_name || "Chưa có tên")} · ${esc(item.email)}</strong><small>${item.active ? "Đang hoạt động" : "Chưa kích hoạt"} · ${esc(roleNames[item.role] || item.role)}</small>
    <form data-form="profile" data-id="${esc(item.user_id)}" class="form-grid"><label>Vai trò<select name="role">${roleOptions(item.role)}</select></label><label>Cơ sở cho chủ cơ sở<select name="facility_id"><option value="">Không gán cơ sở</option>${facilityOptions(item.facility_id)}</select></label><label>Trạng thái<select name="active"><option value="false"${!item.active ? " selected" : ""}>Chưa kích hoạt</option><option value="true"${item.active ? " selected" : ""}>Đang hoạt động</option></select></label><button>Lưu phân quyền</button></form></div>`).join("")}</section>`;
}
function downloadCsv(filename, headers, rows) {
  const url = URL.createObjectURL(new Blob([encodeCsv(headers, rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
async function selectedCsv(form) {
  const file = form.querySelector('input[type="file"]').files[0];
  if (!file) throw new Error("Chọn tệp CSV trước khi nhập.");
  if (file.size > 1_000_000) throw new Error("Tệp CSV vượt quá giới hạn 1 MB.");
  return file.text();
}
async function importFacilities(form) {
  const imported = parseFacilityCsv(await selectedCsv(form), facilities);
  checked(await client.from("pccc_facilities").insert(imported));
  return imported.length;
}
async function importRecords(form) {
  const imported = parseRecordCsv(await selectedCsv(form), form.dataset.facility, form.dataset.kind);
  checked(await client.from("pccc_records").insert(imported));
  return imported.length;
}
function exportCsv(button) {
  const kind = button.dataset.exportCsv;
  if (kind) {
    const rows = records.filter((item) => item.facility_id === button.closest(".panel").querySelector('[data-form="records-import"]')?.dataset.facility && item.kind === kind);
    downloadCsv(`${kind}-pccc.csv`, ["Tên / nội dung", "Chi tiết", "Ngày hết hạn"], rows.map((item) => [item.name, item.details, item.expires_on || ""]));
    return;
  }
  downloadCsv("danh-sach-co-so.csv", ["Tên cơ sở", "Loại hình", "Chủ cơ sở", "Số điện thoại", "Địa chỉ"],
    facilities.map((item) => [item.name, item.facility_type, item.owner_name, item.phone, item.address]));
}
function render() {
  clearFacilityMap();
  document.body.classList.remove("is-guest");
  document.getElementById("login").hidden = true;
  document.getElementById("logout").hidden = false;
  const dashboard = document.getElementById("dashboard");
  dashboard.hidden = false;
  if (!profile.active || profile.role === "pending") {
    dashboard.innerHTML = `<section class="panel"><h1>Tài khoản đang chờ duyệt</h1><p>Liên hệ quản trị viên. Chưa có quyền truy cập dữ liệu.</p></section>`;
    return;
  }
  dashboard.innerHTML = `<h1>Xin chào, ${esc(profile.full_name || profile.email)}</h1><p>Vai trò: ${esc(roleNames[profile.role])}</p>
    ${mapPanel()}${reportPanel()}${profile.role === "admin" ? adminPanel() : ""}
    ${profile.role !== "officer" ? facilities.map(recordsPanel).join("") : ""}
    ${profile.role !== "owner" ? inspectionsPanel() : ""}`;
}
async function refresh() {
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) { showLogin(); if (error) throw error; return; }
  profile = checked(await client.from("pccc_profiles").select("*").eq("user_id", user.id).maybeSingle());
  if (!profile) throw new Error("Chưa có hồ sơ tài khoản. Vui lòng liên hệ quản trị viên.");
  if (!profile.active || profile.role === "pending") { render(); return; }
  const results = await Promise.all([
    profile.role === "officer" ? client.rpc("pccc_facility_directory") : client.from("pccc_facilities").select("*").order("name"),
    profile.role === "officer" ? Promise.resolve({ data: [], error: null }) : client.from("pccc_records").select("*").order("created_at", { ascending: false }),
    profile.role === "owner" ? Promise.resolve({ data: [], error: null }) : client.from("pccc_inspections").select("*").order("created_at", { ascending: false }),
    client.from("pccc_reports").select("*").order("created_at", { ascending: false }),
    profile.role === "admin" ? client.from("pccc_profiles").select("*").order("created_at", { ascending: false }) : Promise.resolve({ data: [], error: null })
  ]);
  [facilities, records, inspections, reports, profiles] = results.map(checked);
  render();
  void showFacilityMap(facilities, {
    map: document.getElementById("facility-map"),
    status: document.getElementById("map-status"),
    locations: document.getElementById("map-locations")
  }, records);
}

document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  const fields = Object.fromEntries(new FormData(form));
  button.disabled = true;
  try {
    notify("");
    checked(await client.auth.signInWithPassword({ email: fields.email.trim(), password: fields.password }));
    form.reset();
    await refresh();
  } catch (error) { notify(`Không đăng nhập được: ${error.message}`); }
  finally { button.disabled = false; }
});
document.getElementById("signupForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  const fields = Object.fromEntries(new FormData(form));
  button.disabled = true;
  try {
    const data = checked(await client.auth.signUp({ email: fields.email.trim(), password: fields.password, options: { data: { full_name: fields.full_name.trim() } } }));
    if (data.session) checked(await client.auth.signOut());
    form.reset();
    notify("Đã gửi yêu cầu. Xác nhận email nếu được yêu cầu và chờ quản trị viên phê duyệt.");
  } catch (error) { notify(`Không đăng ký được: ${error.message}`); }
  finally { button.disabled = false; }
});
document.getElementById("logout").addEventListener("click", async () => {
  try { checked(await client.auth.signOut()); showLogin(); notify("Đã đăng xuất."); }
  catch (error) { notify(`Không đăng xuất được: ${error.message}`); }
});
document.getElementById("dashboard").addEventListener("input", (event) => {
  const field = event.target;
  if (!field.matches("[data-coordinate-address]")) return;
  const form = field.form;
  form.querySelector("[data-latitude]").value = "";
  form.querySelector("[data-longitude]").value = "";
  form.querySelector("[data-coordinate-status]").textContent = "Chuyển sang ô khác để tìm tọa độ.";
});
document.getElementById("dashboard").addEventListener("change", async (event) => {
  const field = event.target;
  if (!field.matches("[data-coordinate-address]")) return;
  const form = field.form;
  const address = field.value.trim();
  const status = form.querySelector("[data-coordinate-status]");
  if (!address) return;
  status.textContent = "Đang tìm tọa độ...";
  try {
    const position = await lookupAddress(address);
    if (!field.isConnected || field.value.trim() !== address) return;
    if (!position) {
      status.textContent = "Chưa tìm được tọa độ phù hợp. Vẫn có thể lưu và sửa địa chỉ sau.";
      return;
    }
    form.querySelector("[data-latitude]").value = position.lat.toFixed(6);
    form.querySelector("[data-longitude]").value = position.lng.toFixed(6);
    status.textContent = `Tọa độ gần đúng, cần xác minh thực địa${position.matchedAddress ? ` · Kết quả: ${position.matchedAddress}` : ""}${position.multiple ? " · Có nhiều kết quả" : ""}.`;
  } catch (error) {
    console.error("Không thể tìm tọa độ:", error);
    if (field.isConnected && field.value.trim() === address) {
      status.textContent = `Không tìm được tọa độ: ${error.message}. Vẫn có thể lưu và thử lại sau.`;
    }
  }
});
document.getElementById("dashboard").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector("button");
  const fields = Object.fromEntries(new FormData(form));
  button.disabled = true;
  try {
    let successMessage = "Đã lưu.";
    if (form.dataset.form === "facility-import") {
      const count = await importFacilities(form);
      successMessage = `Đã nhập ${count} cơ sở.`;
    } else if (form.dataset.form === "records-import") {
      const count = await importRecords(form);
      successMessage = `Đã nhập ${count} mục.`;
    } else if (form.dataset.form === "facility") {
      checked(await client.from("pccc_facilities").insert(fields));
    } else if (form.dataset.form === "facility-address") {
      checked(await client.from("pccc_facilities").update({ address: fields.address }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "record") {
      checked(await client.from("pccc_records").insert({ ...fields, expires_on: fields.expires_on || null, facility_id: form.dataset.facility, kind: form.dataset.kind }));
    } else if (form.dataset.form === "inspection") {
      checked(await client.from("pccc_inspections").insert({ ...fields, officer_id: profile.user_id }));
    } else if (form.dataset.form === "inspection-result") {
      checked(await client.from("pccc_inspections").update({ result: fields.result }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "report") {
      checked(await client.from("pccc_reports").insert({ ...fields, reporter_id: profile.user_id }));
    } else if (form.dataset.form === "profile") {
      if (fields.active === "true" && fields.role === "owner" && !fields.facility_id) throw new Error("Phải chọn cơ sở trước khi kích hoạt chủ cơ sở.");
      checked(await client.from("pccc_profiles").update({ role: fields.role, active: fields.active === "true", facility_id: fields.role === "owner" ? fields.facility_id || null : null }).eq("user_id", form.dataset.id).select().single());
    } else return;
    await refresh();
    notify(successMessage);
  } catch (error) {
    notify(`Không lưu được: ${error.message}`);
  }
  finally { button.disabled = false; }
});
document.getElementById("dashboard").addEventListener("click", async (event) => {
  const exportButton = event.target.closest("[data-export-csv]");
  if (exportButton) {
    try { exportCsv(exportButton); }
    catch (error) { notify(`Không xuất được CSV: ${error.message}`); }
    return;
  }
  const button = event.target.closest("[data-delete-record]");
  if (!button || !window.confirm("Xóa mục này?")) return;
  button.disabled = true;
  try {
    checked(await client.from("pccc_records").delete().eq("id", button.dataset.deleteRecord).select().single());
    await refresh();
    notify("Đã xóa.");
  } catch (error) { notify(`Không xóa được: ${error.message}`); }
  finally { button.disabled = false; }
});
client.auth.getSession().then(({ data, error }) => {
  if (error) throw error;
  return data.session ? refresh() : showLogin();
}).catch((error) => { showLogin(); notify(`Không kết nối được: ${error.message}`); });

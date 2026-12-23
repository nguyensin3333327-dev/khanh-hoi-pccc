import { createClient } from "@supabase/supabase-js";
import { clearFacilityMap, lookupAddress, resizeFacilityMap, showFacilityMap } from "./map.js";
import { dashboardNavigation } from "./dashboard.js";
import { encodeCsv } from "./csv.js";
import { parseFacilityCsv, parseRecordCsv } from "./csv-import.js";
import { hydrantsCsvRows, hydrantsPanel, parseHydrantsCsv } from "./hydrants.js";
import { communityTypes, communityPanel, communityCsv, communityFormFields, parseCommunityCsv } from "./community.js";
import { facilityExpirySafety, safetyOptions } from "./safety.js";
import { calculateExpiry } from "./records.js";
import { facilityDocumentBlob, readSpreadsheet, spreadsheetBlob } from "./office.js";
import { catalogOptions, deviceTypes, documentTypes } from "./pccc-catalog.js";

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
let inspectionAttachments = [];
let reports = [];
let profiles = [];
let hydrants = [];
let community = { points: [], equipment: [], team: [], fire_teams: [], fire_team_equipment: [], officers: [] };
let recordAttachments = [];
let activePage = "overview";
let mapStarted = false;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function telephone(value) {
  const phone = String(value || "").trim();
  return /^\+?[0-9 ()-]{3,30}$/.test(phone) ? `<a href="tel:${esc(phone.replace(/[ ()-]/g, ""))}">${esc(phone)}</a>` : esc(phone || "Chưa có");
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
  document.body.classList.remove("has-dashboard");
  activePage = "overview";
  mapStarted = false;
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
    ${facilities.length ? `<details class="action-details" data-remember="report-add"><summary>+ Ghi nhận sự cố</summary><form data-form="report" class="form-grid"><label>Cơ sở<select name="facility_id" required>${facilityOptions()}</select></label><label>Mô tả sự cố<input name="description" maxlength="1000" required></label><label>Loại sự cố<input name="category" maxlength="200" placeholder="Ví dụ: chập điện"></label><label>Khu vực xảy ra<input name="location" maxlength="500"></label><label>Ngày xảy ra<input name="occurred_on" type="date"></label><label>Kết quả xử lý<input name="outcome" maxlength="1000"></label><button>Ghi nhận sự cố</button></form></details>` : "<p>Chưa có cơ sở được phép chọn.</p>"}
    <div class="item-list">${reports.map((item) => `<details class="item-details" data-remember="report-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(item.description)}</strong><small>${esc(facilities.find((facility) => facility.id === item.facility_id)?.name || "Cơ sở")} · Ghi nhận: ${esc(new Date(item.created_at).toLocaleString("vi-VN"))}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    <p>${item.occurred_on ? `Ngày xảy ra: ${esc(item.occurred_on)}<br>` : ""}${item.category ? `Loại: ${esc(item.category)}<br>` : ""}${item.location ? `Khu vực: ${esc(item.location)}<br>` : ""}${item.outcome ? `Kết quả: ${esc(item.outcome)}` : ""}${!item.occurred_on && !item.category && !item.location && !item.outcome ? "Chưa có thông tin bổ sung." : ""}</p></details>`).join("") || "<p>Chưa có sự cố được ghi nhận.</p>"}</div></section>`;
}
function mapPanel() {
  return `<section class="panel" id="map-panel"><h2>Bản đồ số</h2>
    <div class="map-legend" aria-label="Chú giải bản đồ"><span><i class="legend-dot status-safe"></i>An toàn theo dữ liệu</span><span><i class="legend-dot status-warning"></i>Hết hạn trong 30 ngày / cảnh báo</span><span><i class="legend-dot status-unsafe"></i>Quá hạn / mất an toàn</span><span><i class="legend-dot status-unknown"></i>Chưa đủ dữ liệu/quyền xem</span><span><i class="legend-dot status-hydrant"></i>Trụ nước</span></div>
    <p>Màu được tính từ danh mục thiết bị và đánh giá quản trị viên đã nhập; dữ liệu thiếu hoặc chưa cập nhật có thể làm kết quả không chính xác. Địa chỉ được gửi tới Geoapify để tìm vị trí. Tọa độ chỉ dùng tạm thời để hiển thị, có thể không đúng cửa/cổng; cần xác minh thực địa, không dùng để điều động.</p>
    <div id="facility-map" class="facility-map" aria-label="Bản đồ cơ sở"></div>
    <div id="map-status" role="status" aria-live="polite">Đang tải bản đồ...</div>
    <div id="map-locations"></div></section>`;
}
function safetyOverviewPanel() {
  if (profile.role === "officer") {
    return `<section class="panel safety-overview"><h2>Tình trạng an toàn PCCC</h2><p>Vai trò Cán bộ kiểm tra không có quyền xem danh mục thiết bị của cơ sở; màu và hạn thiết bị không thể tính đầy đủ ở màn hình này.</p></section>`;
  }
  const groups = { safe: [], warning: [], unsafe: [] };
  for (const facility of facilities) groups[facilityExpirySafety(facility, records).status].push(facility);
  const descriptions = {
    safe: "Không ghi nhận thiết bị quá hạn trong dữ liệu đã nhập.",
    warning: "Thiết bị hết hạn trong 30 ngày hoặc có cảnh báo quản trị.",
    unsafe: "Thiết bị quá hạn hoặc có đánh giá mất an toàn."
  };
  return `<section class="safety-overview"><div class="safety-overview-heading"><div><h2>Tình trạng an toàn PCCC</h2><p>Dựa trên danh mục thiết bị đã nhập và đánh giá quản trị viên. Cần xác minh thực tế.</p></div></div>
    <div class="safety-summary-grid">${["safe", "warning", "unsafe"].map((status) => {
      const entries = groups[status];
      return `<article class="safety-summary status-${status}"><header><span class="safety-symbol" aria-hidden="true">${status === "safe" ? "✓" : status === "warning" ? "!" : "×"}</span><div><h3>${status === "safe" ? "An toàn PCCC" : status === "warning" ? "Nguy cơ mất an toàn" : "Mất an toàn PCCC"}</h3><span>${esc(descriptions[status])}</span></div><strong class="safety-count">${entries.length}</strong></header>
        <div class="safety-summary-list">${entries.length ? entries.map((facility) => {
          const assessment = facilityExpirySafety(facility, records);
          const devices = status === "safe" ? [] : status === "unsafe" ? assessment.expiredDevices : assessment.expiringDevices;
          const manualOnly = status !== "safe" && !devices.length;
          return `<div class="safety-facility"><button type="button" class="safety-facility-link" data-jump-facility="${esc(facility.id)}"><strong>${esc(facility.name)}</strong><span>${esc(facility.address)}</span></button>${devices.map((device) => `<small>${device.device_type ? `${esc(device.device_type)} · ` : ""}${esc(device.name)}${device.quantity != null ? ` · SL ${esc(device.quantity)}` : ""} · ${device.daysRemaining < 0 ? `Quá hạn ${Math.abs(device.daysRemaining)} ngày (${esc(device.expires_on)})` : `Còn ${device.daysRemaining} ngày (${esc(device.expires_on)})`}</small>`).join("")}${assessment.undatedDevices.length ? `<small class="safety-undated">Chưa nhập ngày hết hạn: ${assessment.undatedDevices.map((device) => `${device.device_type ? `${esc(device.device_type)} · ` : ""}${esc(device.name)}`).join(", ")}</small>` : ""}${manualOnly ? `<small>Đánh giá cần khắc phục: ${esc(assessment.label)} · Kiểm tra danh mục thiết bị và xác minh thực địa.</small>` : ""}</div>`;
        }).join("") : `<p class="safety-empty">Chưa có cơ sở trong nhóm này.</p>`}</div></article>`;
    }).join("")}</div></section>`;
}
function coordinateFields(item = {}) {
  return `<p class="full" data-coordinate-status aria-live="polite">Nhập địa chỉ để tra cứu với Geoapify và hiển thị trên bản đồ. Xác minh thực địa trước khi sử dụng.</p>`;
}
function csvActions(kind = "", facilityId = "") {
  return `<div class="csv-actions">
    <button type="button" data-export-csv="${kind}">Xuất CSV</button><button type="button" data-export-xlsx="${kind}">Xuất Excel (.xlsx)</button>
    ${kind ? `<form data-form="records-import" data-kind="${kind}" data-facility="${esc(facilityId)}"><label>Nhập CSV hoặc XLSX<input type="file" accept=".csv,.xlsx" required></label><button>Nhập danh sách</button></form>` : `<form data-form="facility-import"><label>Nhập CSV hoặc XLSX cơ sở<input type="file" accept=".csv,.xlsx" required></label><button>Nhập danh sách</button></form>`}
  </div>`;
}
function recordsPanel(item) {
  const sections = Object.entries(kinds).map(([kind, label]) => `<details class="panel record-details" data-remember="record-${esc(item.id)}-${kind}"><summary>${label} <span class="count-pill">${records.filter((record) => record.facility_id === item.id && record.kind === kind).length}</span></summary>
    ${records.filter((record) => record.facility_id === item.id && record.kind === kind).map((record) => `<div class="entry"><strong>${esc(record.name)}</strong><small>${esc(record.details)}${record.device_type ? ` · Loại: ${esc(record.device_type)}` : ""}${record.document_type ? ` · Hồ sơ: ${esc(documentTypes.find(([value]) => value === record.document_type)?.[1] || record.document_type)}` : ""}${record.quantity != null ? ` · Số lượng: ${esc(record.quantity)}` : ""}${record.issued_on ? ` · Ngày lập: ${esc(record.issued_on)}` : ""}${record.valid_months ? ` · Thời hạn: ${esc(record.valid_months)} tháng` : ""}${kind === "document" ? ` · ${record.has_expiry ? "Có thời hạn" : "Không thời hạn"}` : ""}${record.expires_on ? ` · Hạn: ${esc(record.expires_on)}` : ""}</small>
    ${recordAttachments.filter((photo) => photo.record_id === record.id).map((photo) => `<button type="button" data-record-photo="${esc(photo.id)}">Tải ảnh hồ sơ · ${esc(new Date(photo.created_at).toLocaleDateString("vi-VN"))}</button>`).join("")}
    ${kind === "document" && ["admin", "owner"].includes(profile.role) ? `<form data-form="record-photo" data-record-id="${esc(record.id)}"><label>Ảnh minh chứng (JPEG/PNG, tối đa 5 MB)<input type="file" accept="image/jpeg,image/png" required></label><button>Tải ảnh minh chứng</button></form>` : ""}
    <button class="danger" type="button" data-delete-record="${esc(record.id)}">Xóa</button></div>`).join("")}
    ${kind === "document" ? `<p>Quản lý loại hồ sơ và thời hạn để đối chiếu. PC01/PC02/PC04 là mục phân loại tham khảo, không phải tệp mẫu hoặc biên bản chính thức; xác nhận biểu mẫu hiện hành trước khi dùng.</p>` : ""}
    ${kind === "device" ? `<p>Danh mục loại thiết bị gợi ý, không phải danh mục kỹ thuật đầy đủ. Nhập hạn theo nhãn, kiểm định và hồ sơ thực tế.</p>` : ""}
    <form data-form="record" data-facility="${esc(item.id)}" data-kind="${kind}"><label>${kind === "document" ? "Tên hồ sơ" : kind === "device" ? "Tên / model thiết bị" : "Tên / nội dung"}<input name="name" maxlength="250" required></label>
    ${kind === "device" ? `<label>Loại thiết bị<input name="device_type" list="pccc-device-types" maxlength="100" placeholder="Chọn hoặc nhập loại thiết bị" required></label>` : ""}
    ${kind === "document" ? `<label>Loại hồ sơ<select name="document_type" required>${catalogOptions(documentTypes, "", true)}</select></label>` : ""}
    <label>Chi tiết<input name="details" maxlength="1000"></label>${kind === "device" ? `<label>Số lượng<input name="quantity" type="number" min="0" max="1000000" step="1"></label>` : ""}
    ${kind === "document" ? `<label>Ngày lập hồ sơ<input name="issued_on" type="date"></label><label>Tình trạng thời hạn<select name="has_expiry"><option value="false">Không có thời hạn</option><option value="true">Có thời hạn</option></select></label><label>Thời hạn (tháng, nếu có)<input name="valid_months" type="number" min="1" max="1200" step="1" disabled></label><p>Nếu có thời hạn, nhập ngày hết hạn hoặc ngày lập và thời hạn để tính tự động. Đối chiếu với hồ sơ gốc.</p>` : ""}
    <label>Ngày hết hạn${kind === "document" ? "" : " (nếu có)"}<input name="expires_on" type="date"${kind === "document" ? " disabled" : ""}></label><button>Thêm</button></form>
    ${profile.role === "admin" ? csvActions(kind, item.id) : ""}</details>`).join("");
  return `<p>${esc(item.address)} · ${esc(item.facility_type || "Chưa có loại hình")} · ${esc(item.owner_name || "Chưa có chủ cơ sở")} · ${telephone(item.phone)}</p><button type="button" data-facility-word="${esc(item.id)}">Xuất tổng hợp Word</button><div class="record-grid">${sections}</div>`;
}
function inspectionsPanel() {
  return `<section class="panel"><h2>Kiểm tra PCCC</h2><p>Ghi nhận tồn tại, thời hạn khắc phục và đề xuất xử lý; không thay thế biên bản hoặc kết luận chính thức.</p>
    ${profile.role === "officer" && facilities.length ? `<details class="action-details" data-remember="inspection-add"><summary>+ Đăng ký kiểm tra</summary><form data-form="inspection" class="form-grid"><label>Cơ sở<select name="facility_id" required>${facilityOptions()}</select></label><label>Ngày kiểm tra<input name="inspection_date" type="date" required></label><button>Đăng ký kiểm tra</button></form></details>` : ""}
    <div class="item-list">${inspections.map((item) => `<details class="item-details" data-remember="inspection-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(facilities.find((facility) => facility.id === item.facility_id)?.name || "Cơ sở")} · ${esc(item.inspection_date)}</strong><small>${item.issue_found ? `Có nội dung cần khắc phục${item.correction_due_on ? ` · Hạn ${esc(item.correction_due_on)}` : ""}` : "Chưa ghi nhận nội dung cần khắc phục"}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    ${item.proposed_action ? `<p>Đề xuất xử lý: ${esc(item.proposed_action)}</p>` : ""}
    ${profile.role === "officer" ? `<form data-form="inspection-result" data-id="${esc(item.id)}"><label>Có nội dung cần khắc phục?<select name="issue_found"><option value="false"${!item.issue_found ? " selected" : ""}>Không</option><option value="true"${item.issue_found ? " selected" : ""}>Có</option></select></label><label>Thời hạn khắc phục<input name="correction_due_on" type="date" value="${esc(item.correction_due_on || "")}"${item.issue_found ? " required" : " disabled"}></label><label>Đề xuất xử lý<textarea name="proposed_action" maxlength="1000"${item.issue_found ? " required" : " disabled"}>${esc(item.proposed_action || "")}</textarea></label><button>Lưu kết quả kiểm tra</button></form><form data-form="inspection-photo" data-id="${esc(item.id)}"><label>Ảnh minh chứng kiểm tra/khắc phục (JPEG/PNG, tối đa 5 MB)<input type="file" accept="image/jpeg,image/png" required></label><button>Tải ảnh minh chứng</button></form>` : ""}
    ${inspectionAttachments.filter((photo) => photo.inspection_id === item.id).map((photo) => `<button type="button" data-inspection-photo="${esc(photo.id)}">Tải ảnh minh chứng · ${esc(new Date(photo.created_at).toLocaleDateString("vi-VN"))}</button>`).join("")}</details>`).join("") || "<p>Chưa có lịch kiểm tra.</p>"}</div></section>`;
}
function facilitiesPanel() {
  return `<section class="panel" id="facility-list"><h2>Danh sách cơ sở (${facilities.length})</h2>
    <label class="facility-search">Tìm cơ sở<input type="search" data-facility-search placeholder="Tên cơ sở, chủ cơ sở, địa chỉ, loại hình, số điện thoại" autocomplete="off"></label>
    <p data-facility-search-count aria-live="polite">Hiển thị ${facilities.length} cơ sở.</p>
    ${profile.role === "admin" ? `<details class="action-details" data-remember="facility-add"><summary>+ Thêm cơ sở</summary><form data-form="facility" class="form-grid">
    <label>Tên cơ sở<input name="name" maxlength="200" required></label><label>Loại hình<input name="facility_type" maxlength="200"></label><label>Chủ cơ sở<input name="owner_name" maxlength="200"></label><label>Số điện thoại<input name="phone" type="tel" maxlength="40"></label><label class="full">Địa chỉ<input name="address" data-coordinate-address maxlength="500" required></label>${coordinateFields()}<button>Thêm cơ sở</button></form></details>
    <details class="action-details" data-remember="facility-transfer"><summary>Nhập / xuất danh sách</summary>${csvActions()}</details>` : ""}
    <datalist id="pccc-device-types">${deviceTypes.filter(([value]) => value !== "other").map(([, label]) => `<option value="${esc(label)}">`).join("")}</datalist>
    <div class="item-list">${facilities.length ? facilities.map((item) => `<details class="item-details" data-facility-card data-search-text="${esc([item.name, item.owner_name, item.address, item.facility_type, item.phone].join(" "))}" data-remember="facility-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(item.name)}</strong><small>${esc(item.address)}${profile.role === "admin" ? ` · ${esc(facilityExpirySafety(item, records).label)}` : ""}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    ${profile.role === "admin" ? `<details class="action-details" data-remember="facility-edit-${esc(item.id)}"><summary>Đánh giá an toàn và sửa địa chỉ</summary>
      <form data-form="facility-safety" data-id="${esc(item.id)}" class="form-grid"><label>Đánh giá an toàn<select name="safety_status">${safetyOptions(item.safety_status || "unknown")}</select></label><label>Ngày đánh giá<input name="safety_assessed_on" type="date" value="${esc(item.safety_assessed_on || "")}"></label><button>Lưu đánh giá</button></form>
      <form data-form="facility-address" data-id="${esc(item.id)}" class="form-grid"><label>Địa chỉ<input name="address" data-coordinate-address maxlength="500" required value="${esc(item.address)}"></label>${coordinateFields(item)}<button>Lưu địa chỉ</button></form><p>Sau khi lưu, bản đồ sẽ dùng tọa độ đã lưu hoặc tìm lại vị trí từ địa chỉ.</p></details>` : ""}
    ${profile.role === "officer" ? `<p>${esc(item.address)}</p>` : recordsPanel(item)}
    ${profile.role === "admin" ? `<button type="button" class="danger" data-delete-facility="${esc(item.id)}">Xóa cơ sở</button><p>Chỉ có thể xóa khi cơ sở không còn tài khoản, hồ sơ, thiết bị, nhân viên, đội PCCC, kiểm tra hoặc sự cố liên quan.</p>` : ""}</details>`).join("") : "<p>Chưa có cơ sở được phép xem.</p>"}</div></section>`;
}
function contactsPanel() {
  return `<section class="panel"><h2>Số điện thoại chủ cơ sở</h2><p>Chọn cơ sở để xem, gọi hoặc cập nhật thông tin liên lạc. Danh sách gồm cả cơ sở chưa có số điện thoại.</p>
    <div class="item-list">${facilities.map((item) => `<details class="item-details" data-remember="contact-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(item.name)}</strong><small>${esc(item.owner_name || "Chưa có chủ cơ sở")} · ${esc(item.phone || "Chưa có số điện thoại")}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    <p>Liên lạc: ${telephone(item.phone)}</p><form data-form="facility-contact" data-id="${esc(item.id)}" class="form-grid"><label>Chủ cơ sở<input name="owner_name" maxlength="200" value="${esc(item.owner_name)}"></label><label>Số điện thoại<input name="phone" type="tel" maxlength="40" value="${esc(item.phone)}"></label><button>Lưu liên hệ</button></form></details>`).join("") || "<p>Chưa có cơ sở.</p>"}</div></section>`;
}
function approvalsPanel() {
  const others = profiles.filter((item) => item.user_id !== profile.user_id);
  return `<section class="panel"><h2>Quản lý tài khoản (${others.length})</h2><p>Duyệt, phân quyền và khóa/mở quyền truy cập dữ liệu. Chủ cơ sở cần được gán đúng cơ sở; hãy xác minh danh tính trước khi duyệt. Không thể tự thay đổi tài khoản đang đăng nhập. Khóa không thu hồi ngay phiên đăng nhập hoặc dữ liệu đã hiển thị trên thiết bị.</p>
    <div class="item-list">${others.map((item) => `<details class="item-details" data-remember="profile-${esc(item.user_id)}"><summary class="item-summary"><span><strong>${esc(item.full_name || "Chưa có tên")} · ${esc(item.email)}</strong><small>${item.active ? "Đang hoạt động" : item.role === "pending" ? "Chờ duyệt" : "Đã khóa / chưa kích hoạt"} · ${esc(roleNames[item.role] || item.role)}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    <form data-form="profile" data-id="${esc(item.user_id)}" class="form-grid"><label>Vai trò<select name="role">${roleOptions(item.role)}</select></label><label>Cơ sở cho chủ cơ sở<select name="facility_id"><option value="">Không gán cơ sở</option>${facilityOptions(item.facility_id)}</select></label><label>Trạng thái<select name="active"><option value="false"${!item.active ? " selected" : ""}>Đã khóa / chưa kích hoạt</option><option value="true"${item.active ? " selected" : ""}>Đang hoạt động</option></select></label><button>Lưu phân quyền</button></form></details>`).join("") || "<p>Chưa có tài khoản khác.</p>"}</div></section>`;
}
function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function downloadCsv(filename, headers, rows) {
  downloadBlob(filename, new Blob([encodeCsv(headers, rows)], { type: "text/csv;charset=utf-8" }));
}
function validateEvidenceFile(file) {
  if (!file || !["image/jpeg", "image/png"].includes(file.type)) throw new Error("Chọn ảnh JPEG hoặc PNG.");
  if (file.size === 0 || file.size > 5242880) throw new Error("Ảnh phải có dữ liệu và không vượt quá 5 MB.");
  if (!crypto.randomUUID) throw new Error("Trình duyệt không hỗ trợ tạo mã ảnh an toàn.");
}
async function uploadEvidence(file, path) {
  validateEvidenceFile(file);
  const extension = file.type === "image/png" ? "png" : "jpg";
  const objectName = `${path}/${crypto.randomUUID()}.${extension}`;
  checked(await client.storage.from("pccc-inspection-photos").upload(objectName, file, { contentType: file.type, upsert: false }));
  return objectName;
}
async function selectedCsv(form) {
  const file = form.querySelector('input[type="file"]').files[0];
  if (!file) throw new Error("Chọn tệp CSV hoặc XLSX trước khi nhập.");
  if (file.size > 1_000_000) throw new Error("Tệp vượt quá giới hạn 1 MB.");
  return readSpreadsheet(file);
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
function facilityExport(button, kind) {
  if (kind) {
    const rows = records.filter((item) => item.facility_id === button.closest(".panel").querySelector('[data-form="records-import"]')?.dataset.facility && item.kind === kind);
    const extraHeaders = kind === "device" ? ["Loại thiết bị", "Số lượng"] : kind === "document" ? ["Loại hồ sơ", "Có thời hạn", "Ngày lập", "Thời hạn (tháng)"] : [];
    return { filename: `${kind}-pccc`, headers: ["Tên / nội dung", "Chi tiết", "Ngày hết hạn", ...extraHeaders], rows: rows.map((item) => [
      item.name, item.details, item.expires_on || "",
      ...(kind === "device" ? [item.device_type || "", item.quantity ?? ""] : kind === "document" ? [item.document_type || "", item.has_expiry ? "Có" : "Không", item.issued_on || "", item.valid_months ?? ""] : [])
    ]) };
  }
  return { filename: "danh-sach-co-so", headers: ["Tên cơ sở", "Loại hình", "Chủ cơ sở", "Số điện thoại", "Địa chỉ"],
    rows: facilities.map((item) => [item.name, item.facility_type, item.owner_name, item.phone, item.address]) };
}
function render() {
  const dashboard = document.getElementById("dashboard");
  const openDetails = new Set([...dashboard.querySelectorAll("details[data-remember][open]")].map((detail) => detail.dataset.remember));
  clearFacilityMap();
  mapStarted = false;
  document.body.classList.remove("is-guest");
  document.body.classList.add("has-dashboard");
  document.getElementById("login").hidden = true;
  document.getElementById("logout").hidden = false;
  dashboard.hidden = false;
  if (!profile.active || profile.role === "pending") {
    dashboard.innerHTML = `<section class="panel"><h1>Tài khoản đang chờ duyệt</h1><p>Liên hệ quản trị viên. Chưa có quyền truy cập dữ liệu.</p></section>`;
    return;
  }
  dashboard.innerHTML = `<div class="app-shell"><aside class="app-sidebar"><div class="sidebar-brand"><img src="cong-an-hieu.webp" alt=""><span>KHÁNH HỘI<br><strong>QUẢN LÝ PCCC</strong></span></div>
    <div class="sidebar-user"><strong>${esc(profile.full_name || roleNames[profile.role])}</strong><span>Chức vụ: ${esc(roleNames[profile.role])}</span></div>
    <nav class="sidebar-nav" aria-label="Menu chính">${dashboardNavigation(profile.role)}</nav></aside>
    <div class="app-workspace"><header class="dashboard-welcome"><div><span class="dashboard-eyebrow">KHÁNH HỘI · PCCC</span><h1>Xin chào, ${esc(profile.full_name || roleNames[profile.role])}</h1><p>Chức vụ đang thao tác: ${esc(roleNames[profile.role])}</p></div></header>
    <div class="detail-navigation" hidden><button type="button" class="back-button" data-open-page="overview">← Về tổng quan</button></div>
    <div data-page="overview" id="page-overview">${safetyOverviewPanel()}${mapPanel()}</div>
    <div data-page="facilities" id="page-facilities" hidden>${facilitiesPanel()}</div>
    <div data-page="incidents" id="page-incidents" hidden>${reportPanel()}</div>
    ${profile.role === "admin" ? `<div data-page="contacts" id="page-contacts" hidden>${contactsPanel()}</div>
      <div data-page="hydrants" id="page-hydrants" hidden>${hydrantsPanel(hydrants, esc)}</div>
      ${Object.keys(communityTypes).map((type) => `<div data-page="${type}" id="page-${type}" hidden>${communityPanel(type, community[type], community, esc, telephone)}</div>`).join("")}
      <div data-page="approvals" id="page-approvals" hidden>${approvalsPanel()}</div>` : ""}
    ${profile.role !== "owner" ? `<div data-page="inspections" id="page-inspections" hidden>${inspectionsPanel()}</div>` : ""}`;
  dashboard.innerHTML += `</div></div>`;
  dashboard.querySelectorAll("details[data-remember]").forEach((detail) => { detail.open = openDetails.has(detail.dataset.remember); });
  showPage(activePage);
}
function showPage(page, focus = false) {
  const dashboard = document.getElementById("dashboard");
  const pages = [...dashboard.querySelectorAll("[data-page]")];
  if (!pages.some((entry) => entry.dataset.page === page)) page = "overview";
  activePage = page;
  for (const entry of pages) entry.hidden = entry.dataset.page !== page;
  dashboard.querySelector(".detail-navigation").hidden = page === "overview";
  dashboard.querySelectorAll(".sidebar-link").forEach((link) => {
    link.setAttribute("aria-current", link.dataset.openPage === page ? "page" : "false");
  });
  if (page === "overview") {
    if (!mapStarted) {
      mapStarted = true;
      void showFacilityMap(facilities, {
        map: document.getElementById("facility-map"),
        status: document.getElementById("map-status"),
        locations: document.getElementById("map-locations")
      }, records, hydrants, profile.role !== "officer", recordAttachments, downloadRecordPhoto);
    } else {
      requestAnimationFrame(resizeFacilityMap);
    }
  }
  if (focus) {
    const heading = pages.find((entry) => entry.dataset.page === page)?.querySelector("h2");
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  }
}
async function loadAll(query, label) {
  const rows = [];
  for (;;) {
    const response = await query().range(rows.length, rows.length + 499);
    const page = checked(response);
    if (!Number.isSafeInteger(response.count) || response.count < 0 || !Array.isArray(page)) throw new Error(`Không thể xác định đầy đủ số dòng của ${label}.`);
    rows.push(...page);
    if (rows.length >= response.count) return { data: rows, error: null };
    if (!page.length) throw new Error(`Không thể tải đầy đủ dữ liệu của ${label}.`);
  }
}
function loadAllRows(table, order = "id") {
  return loadAll(() => client.from(table).select("*", { count: "exact" }).order(order), table);
}
function loadFacilityDirectory() {
  return loadAll(() => client.rpc("pccc_facility_directory", {}, { count: "exact" }).order("id"), "danh sách cơ sở");
}
async function refresh() {
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) { showLogin(); if (error) throw error; return; }
  profile = checked(await client.from("pccc_profiles").select("*").eq("user_id", user.id).maybeSingle());
  if (!profile) throw new Error("Chưa có hồ sơ tài khoản. Vui lòng liên hệ quản trị viên.");
  if (!profile.active || profile.role === "pending") { render(); return; }
  const results = await Promise.all([
    profile.role === "officer" ? loadFacilityDirectory() : loadAllRows("pccc_facilities"),
    profile.role === "officer" ? Promise.resolve({ data: [], error: null }) : loadAllRows("pccc_records"),
    profile.role === "owner" ? Promise.resolve({ data: [], error: null }) : loadAllRows("pccc_inspections"),
    loadAllRows("pccc_reports"),
    profile.role === "admin" ? loadAllRows("pccc_profiles", "user_id") : Promise.resolve({ data: [], error: null }),
    profile.role === "admin" ? loadAllRows("pccc_hydrants") : Promise.resolve({ data: [], error: null }),
    ...Object.values(communityTypes).map((config) => profile.role === "admin" ? loadAllRows(config.table) : Promise.resolve({ data: [], error: null })),
    profile.role !== "owner" ? loadAllRows("pccc_inspection_attachments") : Promise.resolve({ data: [], error: null }),
    profile.role !== "officer" ? loadAllRows("pccc_record_attachments") : Promise.resolve({ data: [], error: null })
  ]);
  const data = results.map(checked);
  [facilities, records, inspections, reports, profiles, hydrants] = data;
  facilities.sort((a, b) => a.name.localeCompare(b.name, "vi"));
  for (const list of [records, inspections, reports, profiles]) list.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  community = Object.fromEntries(Object.keys(communityTypes).map((type, index) => [type, data[index + 6]]));
  inspectionAttachments = data[6 + Object.keys(communityTypes).length];
  recordAttachments = data[7 + Object.keys(communityTypes).length];
  render();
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
  if (field.matches("[data-facility-search]")) {
    const query = field.value.trim().toLocaleLowerCase("vi");
    const cards = [...document.querySelectorAll("[data-facility-card]")];
    let visible = 0;
    for (const card of cards) {
      const matches = card.dataset.searchText.toLocaleLowerCase("vi").includes(query);
      card.hidden = !matches;
      if (matches) visible++;
    }
    const count = document.querySelector("[data-facility-search-count]");
    if (count) count.textContent = `Hiển thị ${visible}/${cards.length} cơ sở.`;
    return;
  }
  const recordForm = field.closest('[data-form="record"][data-kind="document"]');
  if (recordForm && (field.name === "issued_on" || field.name === "valid_months")) {
    const issued = recordForm.elements.issued_on.value;
    const months = recordForm.elements.valid_months.value;
    const expiry = recordForm.elements.expires_on;
    if (issued && months) {
      expiry.value = calculateExpiry(issued, months) || "";
      expiry.readOnly = true;
      expiry.dataset.calculated = "true";
    } else {
      if (expiry.dataset.calculated) expiry.value = "";
      expiry.readOnly = false;
      delete expiry.dataset.calculated;
    }
  }
  const communityForm = field.closest('[data-form="community-add"], [data-form="community-update"]');
  if (communityForm && ["equipment", "fire_team_equipment"].includes(communityForm.dataset.community) &&
      (field.name === "issued_on" || field.name === "valid_months")) {
    const issued = communityForm.elements.issued_on.value;
    const months = communityForm.elements.valid_months.value;
    const expiry = communityForm.elements.expires_on;
    if (issued && months) {
      expiry.value = calculateExpiry(issued, months) || "";
      expiry.readOnly = true;
      expiry.dataset.calculated = "true";
    } else {
      if (expiry.dataset.calculated) expiry.value = "";
      expiry.readOnly = false;
      delete expiry.dataset.calculated;
    }
  }
  if (!field.matches("[data-coordinate-address]")) return;
  const form = field.form;
  form.querySelector("[data-coordinate-status]").textContent = "Chuyển sang ô khác để tra cứu với Geoapify.";
});
document.getElementById("dashboard").addEventListener("change", async (event) => {
  const field = event.target;
  const inspectionForm = field.closest('[data-form="inspection-result"]');
  if (inspectionForm && field.name === "issue_found") {
    const hasIssue = field.value === "true";
    inspectionForm.elements.correction_due_on.disabled = !hasIssue;
    inspectionForm.elements.correction_due_on.required = hasIssue;
    inspectionForm.elements.proposed_action.disabled = !hasIssue;
    inspectionForm.elements.proposed_action.required = hasIssue;
    if (!hasIssue) {
      inspectionForm.elements.correction_due_on.value = "";
      inspectionForm.elements.proposed_action.value = "";
    }
    return;
  }
  const documentForm = field.closest('[data-form="record"][data-kind="document"]');
  if (documentForm && field.name === "has_expiry") {
    const hasExpiry = field.value === "true";
    documentForm.elements.expires_on.disabled = !hasExpiry;
    documentForm.elements.expires_on.required = hasExpiry;
    documentForm.elements.valid_months.disabled = !hasExpiry;
    if (!hasExpiry) {
      documentForm.elements.expires_on.value = "";
      documentForm.elements.valid_months.value = "";
    }
    return;
  }
  if (!field.matches("[data-coordinate-address]")) return;
  const form = field.form;
  const address = field.value.trim();
  const status = form.querySelector("[data-coordinate-status]");
  if (!address) return;
  status.textContent = "Đang tra cứu Geoapify...";
  try {
    const position = await lookupAddress(address);
    if (!field.isConnected || field.value.trim() !== address) return;
    if (!position) {
      status.textContent = "Geoapify chưa tìm được vị trí phù hợp. Có thể lưu địa chỉ và kiểm tra lại.";
      return;
    }
    status.textContent = "Geoapify đã tìm thấy vị trí; mở Bản đồ số để xem. Cần xác minh thực địa.";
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
  let saved = false;
  try {
    let successMessage = "Đã lưu.";
    if (form.dataset.form === "facility-import") {
      const count = await importFacilities(form);
      successMessage = `Đã nhập ${count} cơ sở.`;
    } else if (form.dataset.form === "records-import") {
      const count = await importRecords(form);
      successMessage = `Đã nhập ${count} mục.`;
    } else if (form.dataset.form === "hydrant") {
      checked(await client.from("pccc_hydrants").insert(fields));
    } else if (form.dataset.form === "hydrant-update") {
      checked(await client.from("pccc_hydrants").update(fields).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "hydrant-import") {
      const entries = parseHydrantsCsv(await selectedCsv(form));
      checked(await client.from("pccc_hydrants").insert(entries));
      successMessage = `Đã nhập ${entries.length} trụ nước.`;
    } else if (form.dataset.form === "community-add" || form.dataset.form === "community-update" || form.dataset.form === "community-import") {
      const type = form.dataset.community;
      if (!Object.prototype.hasOwnProperty.call(communityTypes, type)) throw new Error("Danh mục không hợp lệ.");
      const table = communityTypes[type].table;
      if (form.dataset.form === "community-import") {
        const entries = parseCommunityCsv(type, await selectedCsv(form), community);
        checked(await client.from(table).insert(entries));
        successMessage = `Đã nhập ${entries.length} mục.`;
      } else {
        const entry = communityFormFields(type, fields);
        if (form.dataset.form === "community-update") {
          checked(await client.from(table).update(entry).eq("id", form.dataset.id).select().single());
        } else {
          checked(await client.from(table).insert(entry));
        }
      }
    } else if (form.dataset.form === "facility") {
      checked(await client.from("pccc_facilities").insert(fields));
    } else if (form.dataset.form === "facility-address") {
      checked(await client.from("pccc_facilities").update({ address: fields.address }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "facility-contact") {
      checked(await client.from("pccc_facilities").update({ owner_name: fields.owner_name.trim(), phone: fields.phone.trim() }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "facility-safety") {
      checked(await client.from("pccc_facilities").update({ safety_status: fields.safety_status, safety_assessed_on: fields.safety_assessed_on || null }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "record") {
      const quantity = fields.quantity === undefined || fields.quantity === "" ? null : Number(fields.quantity);
      const months = fields.valid_months === undefined || fields.valid_months === "" ? null : Number(fields.valid_months);
      const hasExpiry = form.dataset.kind === "document" && fields.has_expiry === "true";
      if (months !== null && (!hasExpiry || !fields.issued_on)) throw new Error("Cần chọn Có thời hạn và nhập ngày lập khi khai báo thời hạn theo tháng.");
      if (hasExpiry && !fields.expires_on && !(fields.issued_on && months)) throw new Error("Với hồ sơ có thời hạn, nhập ngày hết hạn hoặc ngày lập và thời hạn.");
      checked(await client.from("pccc_records").insert({
        ...fields,
        device_type: fields.device_type || "",
        document_type: fields.document_type || "",
        has_expiry: hasExpiry,
        quantity,
        issued_on: fields.issued_on || null,
        valid_months: hasExpiry ? months : null,
        expires_on: form.dataset.kind === "document" && !hasExpiry ? null : fields.expires_on || null,
        facility_id: form.dataset.facility,
        kind: form.dataset.kind
      }));
    } else if (form.dataset.form === "inspection") {
      checked(await client.from("pccc_inspections").insert({ ...fields, officer_id: profile.user_id }));
    } else if (form.dataset.form === "inspection-result") {
      const issueFound = fields.issue_found === "true";
      if (issueFound && (!fields.correction_due_on || !fields.proposed_action?.trim())) {
        throw new Error("Khi có nội dung cần khắc phục, nhập thời hạn và đề xuất xử lý.");
      }
      checked(await client.from("pccc_inspections").update({
        issue_found: issueFound,
        correction_due_on: issueFound ? fields.correction_due_on : null,
        proposed_action: issueFound ? fields.proposed_action.trim() : "",
        result: issueFound ? fields.proposed_action.trim() : "Không ghi nhận nội dung cần khắc phục"
      }).eq("id", form.dataset.id).select().single());
    } else if (form.dataset.form === "inspection-photo") {
      const file = form.querySelector('input[type="file"]').files[0];
      let objectName;
      try {
        objectName = await uploadEvidence(file, `${profile.user_id}/${form.dataset.id}`);
      } catch (error) {
        throw new Error(`Không tải được ảnh minh chứng: ${error.message}`);
      }
      try {
        checked(await client.from("pccc_inspection_attachments").insert({ inspection_id: form.dataset.id, uploaded_by: profile.user_id, object_name: objectName }));
      } catch (error) {
        throw new Error(`Ảnh đã tải lên nhưng liên kết có thể chưa được ghi: ${error.message}. Liên hệ quản trị viên kiểm tra trước khi thử lại.`);
      }
      successMessage = "Đã tải ảnh minh chứng kiểm tra.";
    } else if (form.dataset.form === "record-photo") {
      const file = form.querySelector('input[type="file"]').files[0];
      let objectName;
      try {
        objectName = await uploadEvidence(file, `records/${profile.user_id}/${form.dataset.recordId}`);
      } catch (error) {
        throw new Error(`Không tải được ảnh minh chứng: ${error.message}`);
      }
      try {
        checked(await client.from("pccc_record_attachments").insert({
          record_id: form.dataset.recordId,
          uploaded_by: profile.user_id,
          object_name: objectName
        }));
      } catch (error) {
        throw new Error(`Ảnh đã tải lên nhưng liên kết chưa được ghi: ${error.message}. Liên hệ quản trị viên kiểm tra trước khi thử lại.`);
      }
      successMessage = "Đã tải ảnh minh chứng hồ sơ.";
    } else if (form.dataset.form === "report") {
      checked(await client.from("pccc_reports").insert({ ...fields, occurred_on: fields.occurred_on || null, reporter_id: profile.user_id }));
    } else if (form.dataset.form === "profile") {
      if (fields.active === "true" && fields.role === "pending") throw new Error("Phải chọn vai trò trước khi kích hoạt tài khoản.");
      if (fields.active === "true" && fields.role === "owner" && !fields.facility_id) throw new Error("Phải chọn cơ sở trước khi kích hoạt chủ cơ sở.");
      checked(await client.from("pccc_profiles").update({ role: fields.role, active: fields.active === "true", facility_id: fields.role === "owner" ? fields.facility_id || null : null }).eq("user_id", form.dataset.id).select().single());
    } else return;
    saved = true;
    await refresh();
    notify(successMessage);
  } catch (error) {
    notify(saved ? `Đã lưu nhưng không tải lại được dữ liệu: ${error.message}. Không nhập lại trước khi kiểm tra.` : `Không lưu được: ${error.message}`);
  }
  finally { button.disabled = false; }
});
async function downloadRecordPhoto(button) {
  button.disabled = true;
  try {
    const photo = recordAttachments.find((item) => item.id === button.dataset.recordPhoto);
    if (!photo) throw new Error("Không tìm thấy ảnh hồ sơ.");
    const blob = checked(await client.storage.from("pccc-inspection-photos").download(photo.object_name));
    downloadBlob(photo.object_name.endsWith(".png") ? "anh-ho-so-pccc.png" : "anh-ho-so-pccc.jpg", blob);
  } catch (error) { notify(`Không tải được ảnh hồ sơ: ${error.message}`); }
  finally { button.disabled = false; }
}

document.getElementById("dashboard").addEventListener("click", async (event) => {
  const navigation = event.target.closest("[data-open-page]");
  if (navigation) {
    showPage(navigation.dataset.openPage, true);
    return;
  }
  const facilityJump = event.target.closest("[data-jump-facility]");
  if (facilityJump) {
    showPage("facilities", true);
    const facilityDetail = [...document.querySelectorAll("#page-facilities [data-remember]")].find((item) => item.dataset.remember === `facility-${facilityJump.dataset.jumpFacility}`);
    if (facilityDetail) {
      facilityDetail.open = true;
      const deviceDetails = [...facilityDetail.querySelectorAll("[data-remember]")].find((item) => item.dataset.remember === `record-${facilityJump.dataset.jumpFacility}-device`);
      if (deviceDetails) deviceDetails.open = true;
      facilityDetail.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }
  const facilityDelete = event.target.closest("[data-delete-facility]");
  if (facilityDelete) {
    const facility = facilities.find((item) => item.id === facilityDelete.dataset.deleteFacility);
    if (!facility) { notify("Không tìm thấy cơ sở. Hãy tải lại dữ liệu."); return; }
    if (!window.confirm(`Xóa cơ sở “${facility.name}”? Chỉ xóa được khi không còn dữ liệu hoặc tài khoản liên quan.`)) return;
    facilityDelete.disabled = true;
    let deleted = false;
    try {
      const deletedId = checked(await client.rpc("pccc_delete_empty_facility", { p_facility_id: facility.id }));
      if (deletedId !== facility.id) throw new Error("Không xác nhận được cơ sở đã xóa. Hãy tải lại dữ liệu trước khi thử lại.");
      deleted = true;
      await refresh();
      notify("Đã xóa cơ sở.");
    } catch (error) {
      if (deleted) notify(`Đã xóa cơ sở nhưng không tải lại được dữ liệu: ${error.message}. Hãy tải lại trước khi thử lại.`);
      else if (error.code === "23503") notify("Không thể xóa: cơ sở còn tài khoản hoặc dữ liệu liên quan. Cần xử lý các liên kết theo quy định trước.");
      else if (error.code === "PGRST202") notify("Chưa thiết lập chức năng xóa an toàn trên cơ sở dữ liệu. Liên hệ quản trị viên.");
      else notify(`Không xác nhận được việc xóa cơ sở: ${error.message}. Hãy tải lại và kiểm tra trước khi thử lại.`);
    } finally { facilityDelete.disabled = false; }
    return;
  }
  const photoButton = event.target.closest("[data-inspection-photo]");
  if (photoButton) {
    photoButton.disabled = true;
    try {
      const photo = inspectionAttachments.find((item) => item.id === photoButton.dataset.inspectionPhoto);
      if (!photo) throw new Error("Không tìm thấy ảnh biên bản.");
      const blob = checked(await client.storage.from("pccc-inspection-photos").download(photo.object_name));
      downloadBlob(photo.object_name.endsWith(".png") ? "anh-bien-ban.png" : "anh-bien-ban.jpg", blob);
    } catch (error) { notify(`Không tải được ảnh biên bản: ${error.message}`); }
    finally { photoButton.disabled = false; }
    return;
  }
  const recordPhotoButton = event.target.closest("[data-record-photo]");
  if (recordPhotoButton) {
    await downloadRecordPhoto(recordPhotoButton);
    return;
  }
  const wordButton = event.target.closest("[data-facility-word]");
  if (wordButton) {
    wordButton.disabled = true;
    try {
      const facility = facilities.find((item) => item.id === wordButton.dataset.facilityWord);
      if (!facility) throw new Error("Không tìm thấy cơ sở.");
      downloadBlob("tong-hop-co-so-pccc.docx", await facilityDocumentBlob(facility, records));
    } catch (error) { notify(`Không xuất được Word: ${error.message}`); }
    finally { wordButton.disabled = false; }
    return;
  }
  const xlsxButton = event.target.closest("[data-export-xlsx]");
  if (xlsxButton) {
    xlsxButton.disabled = true;
    try {
      const { filename, headers, rows } = facilityExport(xlsxButton, xlsxButton.dataset.exportXlsx);
      downloadBlob(`${filename}.xlsx`, await spreadsheetBlob(headers, rows));
    } catch (error) { notify(`Không xuất được Excel: ${error.message}`); }
    finally { xlsxButton.disabled = false; }
    return;
  }
  const communityXlsx = event.target.closest("[data-community-xlsx]");
  if (communityXlsx) {
    communityXlsx.disabled = true;
    try {
      const type = communityXlsx.dataset.communityXlsx;
      if (!Object.prototype.hasOwnProperty.call(communityTypes, type)) throw new Error("Danh mục không hợp lệ.");
      const { headers, rows } = communityCsv(type, community[type], community);
      downloadBlob(`${type}-pccc.xlsx`, await spreadsheetBlob(headers, rows));
    } catch (error) { notify(`Không xuất được Excel: ${error.message}`); }
    finally { communityXlsx.disabled = false; }
    return;
  }
  const hydrantXlsx = event.target.closest("[data-xlsx-hydrants]");
  if (hydrantXlsx) {
    hydrantXlsx.disabled = true;
    try {
      downloadBlob("danh-sach-tru-nuoc.xlsx", await spreadsheetBlob(["Địa chỉ", "Tình trạng", "Ghi chú"], hydrantsCsvRows(hydrants)));
    } catch (error) { notify(`Không xuất được Excel: ${error.message}`); }
    finally { hydrantXlsx.disabled = false; }
    return;
  }
  const communityExport = event.target.closest("[data-community-export]");
  if (communityExport) {
    try {
      const type = communityExport.dataset.communityExport;
      if (!Object.prototype.hasOwnProperty.call(communityTypes, type)) throw new Error("Danh mục không hợp lệ.");
      const { headers, rows } = communityCsv(type, community[type], community);
      downloadCsv(`${type}-pccc.csv`, headers, rows);
    } catch (error) { notify(`Không xuất được CSV: ${error.message}`); }
    return;
  }
  const communityDelete = event.target.closest("[data-community-delete]");
  if (communityDelete) {
    if (!window.confirm("Xóa mục này?")) return;
    communityDelete.disabled = true;
    try {
      const type = communityDelete.dataset.communityDelete;
      if (!Object.prototype.hasOwnProperty.call(communityTypes, type)) throw new Error("Danh mục không hợp lệ.");
      checked(await client.from(communityTypes[type].table).delete().eq("id", communityDelete.dataset.id).select().single());
      await refresh();
      notify("Đã xóa.");
    } catch (error) { notify(`Không xóa được: ${error.message}`); }
    finally { communityDelete.disabled = false; }
    return;
  }
  const hydrantExport = event.target.closest("[data-export-hydrants]");
  if (hydrantExport) {
    try { downloadCsv("danh-sach-tru-nuoc.csv", ["Địa chỉ", "Tình trạng", "Ghi chú"], hydrantsCsvRows(hydrants)); }
    catch (error) { notify(`Không xuất được CSV: ${error.message}`); }
    return;
  }
  const hydrantDelete = event.target.closest("[data-delete-hydrant]");
  if (hydrantDelete) {
    if (!window.confirm("Xóa trụ nước này?")) return;
    hydrantDelete.disabled = true;
    try {
      checked(await client.from("pccc_hydrants").delete().eq("id", hydrantDelete.dataset.deleteHydrant).select().single());
      await refresh();
      notify("Đã xóa trụ nước.");
    } catch (error) { notify(`Không xóa được trụ nước: ${error.message}`); }
    finally { hydrantDelete.disabled = false; }
    return;
  }
  const exportButton = event.target.closest("[data-export-csv]");
  if (exportButton) {
    try {
      const { filename, headers, rows } = facilityExport(exportButton, exportButton.dataset.exportCsv);
      downloadCsv(`${filename}.csv`, headers, rows);
    }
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

import { normalizeHeader, parseCsv } from "./csv.js";
import { calculateExpiry } from "./records.js";

export const communityTypes = {
  points: {
    title: "Điểm chữa cháy công cộng",
    table: "pccc_fire_points",
    fields: [
      { key: "address", label: "Địa chỉ", required: true, max: 500 },
      { key: "notes", label: "Ghi chú", max: 1000 }
    ]
  },
  equipment: {
    title: "Thiết bị tại điểm chữa cháy công cộng",
    table: "pccc_fire_point_equipment",
    fields: [
      { key: "point_id", label: "Địa chỉ điểm chữa cháy", type: "point", required: true },
      { key: "name", label: "Tên thiết bị", required: true, max: 250 },
      { key: "quantity", label: "Số lượng", type: "number", min: 0, max: 1000000 },
      { key: "issued_on", label: "Ngày kiểm định / nạp gần nhất", type: "date" },
      { key: "valid_months", label: "Thời hạn (tháng)", type: "number", min: 1, max: 1200 },
      { key: "expires_on", label: "Ngày hết hạn", type: "date" },
      { key: "notes", label: "Ghi chú", max: 1000 }
    ]
  },
  team: {
    title: "Tổ liên gia PCCC",
    table: "pccc_neighborhood_team",
    fields: [
      { key: "team_name", label: "Tên / số tổ liên gia", required: true, max: 200 },
      { key: "full_name", label: "Họ và tên", required: true, max: 200 },
      { key: "birth_year", label: "Năm sinh", type: "number", min: 1900, max: 2100 },
      { key: "phone", label: "Số điện thoại", type: "tel", max: 40 },
      { key: "address", label: "Địa chỉ cư trú", max: 500 },
      { key: "position", label: "Chức vụ", max: 200 },
      { key: "notes", label: "Ghi chú", max: 1000 }
    ]
  },
  fire_teams: {
    title: "Tổ chữa cháy công cộng",
    table: "pccc_public_fire_teams",
    fields: [
      { key: "name", label: "Tên / số tổ", required: true, max: 200 },
      { key: "address", label: "Địa chỉ", required: true, max: 500 },
      { key: "leader_name", label: "Tổ trưởng", max: 200 },
      { key: "notes", label: "Ghi chú", max: 1000 }
    ]
  },
  fire_team_equipment: {
    title: "Thiết bị tổ chữa cháy công cộng",
    table: "pccc_public_fire_team_equipment",
    fields: [
      { key: "team_id", label: "Tên / số tổ", type: "fireteam", required: true },
      { key: "name", label: "Loại thiết bị", required: true, max: 250 },
      { key: "quantity", label: "Số lượng", type: "number", min: 0, max: 1000000 },
      { key: "issued_on", label: "Ngày kiểm định / nạp gần nhất", type: "date" },
      { key: "valid_months", label: "Thời hạn (tháng)", type: "number", min: 1, max: 1200 },
      { key: "expires_on", label: "Ngày hết hạn", type: "date" },
      { key: "notes", label: "Ghi chú", max: 1000 }
    ]
  },
  officers: {
    title: "Danh bạ cảnh sát khu vực",
    table: "pccc_police_contacts",
    fields: [
      { key: "full_name", label: "Họ và tên", required: true, max: 200 },
      { key: "area", label: "Khu vực phụ trách", max: 500 },
      { key: "phone", label: "Số điện thoại", type: "tel", max: 40 }
    ]
  }
};

function inputs(config, item, relations, esc) {
  return config.fields.map((field) => {
    if (field.type === "point" || field.type === "fireteam") {
      const entries = field.type === "point" ? relations.points : relations.fire_teams;
      const value = field.type === "point" ? item.point_id : item.team_id;
      const options = entries.map((entry) => `<option value="${esc(entry.id)}"${entry.id === value ? " selected" : ""}>${esc(field.type === "point" ? entry.address : entry.name)}</option>`).join("");
      return `<label>${field.label}<select name="${field.key}"${field.required ? " required" : ""}><option value="">Chọn ${field.type === "point" ? "điểm chữa cháy" : "tổ"}</option>${options}</select></label>`;
    }
    const type = field.type || "text";
    const range = type === "number" ? ` min="${field.min}" max="${field.max}" step="1"` : "";
    const maxlength = type === "text" || type === "tel" ? ` maxlength="${field.max}"` : "";
    return `<label>${field.label}<input name="${field.key}" type="${type}"${field.required ? " required" : ""}${range}${maxlength} value="${esc(item[field.key] ?? "")}"></label>`;
  }).join("");
}

export function communityPanel(type, items, relations, esc, telephone) {
  const config = communityTypes[type];
  const title = (item) => type === "equipment" || type === "fire_team_equipment"
    ? item.name
    : type === "points" ? item.name || item.address
      : type === "team" ? `${item.team_name || "Chưa phân tổ"} · ${item.full_name}`
        : type === "fire_teams" ? item.name : item.full_name;
  const description = (item) => type === "equipment"
    ? `${relations.points.find((point) => point.id === item.point_id)?.address || "Chưa có địa chỉ"} · Số lượng: ${item.quantity ?? "Chưa có"} · Kiểm định/nạp: ${item.issued_on || "Chưa nhập"} · ${item.valid_months ? `${item.valid_months} tháng · ` : ""}Hạn: ${item.expires_on || "Chưa nhập"}`
    : type === "fire_team_equipment"
      ? `${relations.fire_teams.find((team) => team.id === item.team_id)?.name || "Chưa có tổ"} · Số lượng: ${item.quantity ?? "Chưa có"} · Kiểm định/nạp: ${item.issued_on || "Chưa nhập"} · ${item.valid_months ? `${item.valid_months} tháng · ` : ""}Hạn: ${item.expires_on || "Chưa nhập"}`
      : type === "team" ? `${item.position || "Chưa có chức vụ"} · ${item.address || "Chưa có địa chỉ"}`
        : type === "fire_teams" ? item.address
          : type === "officers" ? item.area : item.notes;
  const renderItem = (item) => `<details class="item-details" data-remember="community-${type}-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(title(item))}</strong><small>${esc(description(item) || "Nhấn để xem chi tiết")}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
    ${item.phone ? `<p>Liên lạc: ${telephone(item.phone)}</p>` : ""}<form data-form="community-update" data-community="${type}" data-id="${esc(item.id)}" class="form-grid">
    ${inputs(config, item, relations, esc)}<button>Lưu</button></form>
    ${type === "fire_teams" ? `<h3>Thiết bị trong tổ</h3>${relations.fire_team_equipment.filter((entry) => entry.team_id === item.id).map((entry) => `<p>${esc(entry.name)} · SL ${esc(entry.quantity ?? "Chưa có")} · Kiểm định/nạp: ${esc(entry.issued_on || "Chưa nhập")} · ${entry.valid_months ? `${esc(entry.valid_months)} tháng · ` : ""}Hạn: ${esc(entry.expires_on || "Chưa nhập")}</p>`).join("") || "<p>Chưa khai báo thiết bị.</p>"}` : ""}
    <button type="button" class="danger" data-community-delete="${type}" data-id="${esc(item.id)}">Xóa</button></details>`;
  const list = type === "team"
    ? [...items.reduce((groups, item) => {
        const name = item.team_name || "Chưa phân tổ";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(item);
        return groups;
    }, new Map())].map(([name, members]) => `<section class="team-group"><h3>${esc(name)} <span class="count-pill">${members.length} thành viên</span></h3><div class="item-list">${members.map(renderItem).join("")}</div></section>`).join("")
    : items.map(renderItem).join("");
  return `<section class="panel" id="community-${type}"><h2>${config.title} (${items.length})</h2>
    <p>Chỉ quản trị viên được xem và sửa. Xuất CSV hoặc Excel để lấy tên cột; nhập chỉ thêm mới và không tự xóa dữ liệu.${type === "fire_teams" ? " Xóa tổ cần xóa thiết bị liên kết trước." : ""}</p>
    <details class="action-details" data-remember="community-${type}-add"><summary>+ Thêm mục mới</summary>
    <form data-form="community-add" data-community="${type}" class="form-grid">${inputs(config, {}, relations, esc)}<button>Thêm</button></form></details>
    <details class="action-details" data-remember="community-${type}-transfer"><summary>Nhập / xuất danh sách</summary><div class="csv-actions">
      <button type="button" data-community-export="${type}">Xuất CSV</button><button type="button" data-community-xlsx="${type}">Xuất Excel (.xlsx)</button>
      <form data-form="community-import" data-community="${type}"><label>Nhập CSV hoặc XLSX<input type="file" accept=".csv,.xlsx" required></label><button>Nhập danh sách</button></form>
    </div></details>
    <div class="item-list">${items.length ? list : "<p>Chưa có dữ liệu.</p>"}</div></section>`;
}

function valueFor(field, value, points, line) {
  let text = String(value ?? "").trim();
  if (field.type === "tel" && /^'\+\d/.test(text)) text = text.slice(1);
  if (!text) {
    if (field.required) throw new Error(`Dòng ${line}: ${field.label} là bắt buộc.`);
    return field.type === "number" || field.type === "date" ? null : "";
  }
  if (field.type === "point" || field.type === "fireteam") {
    const list = field.type === "point" ? points : points.fire_teams;
    const matches = list.filter((point) => (field.type === "point" ? point.address : point.name).trim().toLocaleLowerCase("vi") === text.toLocaleLowerCase("vi"));
    if (matches.length !== 1) throw new Error(`Dòng ${line}: địa chỉ điểm chữa cháy không tồn tại hoặc bị trùng.`);
    return matches[0].id;
  }
  if (field.type === "number") {
    const number = Number(text);
    if (!/^\d+$/.test(text) || !Number.isSafeInteger(number) || number < field.min || number > field.max) {
      throw new Error(`Dòng ${line}: ${field.label} phải là số nguyên từ ${field.min} đến ${field.max}.`);
    }
    return number;
  }
  if (field.type === "date") {
    const date = new Date(`${text}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== text) {
      throw new Error(`Dòng ${line}: ${field.label} phải theo định dạng YYYY-MM-DD.`);
    }
  } else if (text.length > field.max) {
    throw new Error(`Dòng ${line}: ${field.label} tối đa ${field.max} ký tự.`);
  }
  return text;
}

export function parseCommunityCsv(type, text, points) {
  const config = communityTypes[type];
  if (!config) throw new Error("Danh mục không hợp lệ.");
  const { headers, rows } = parseCsv(text);
  if (rows.length > 500 || headers.length > 20) throw new Error("Tệp tối đa 500 dòng dữ liệu và 20 cột.");
  const columns = headers.map(normalizeHeader);
  const indices = config.fields.map((field) => columns.indexOf(normalizeHeader(field.label)));
  config.fields.forEach((field, index) => {
    if (field.required && indices[index] < 0) throw new Error(`Thiếu cột ${field.label}.`);
  });
  return rows.map((row, index) => {
    if (row.length > headers.length && row.slice(headers.length).some((cell) => cell.trim())) throw new Error(`Dòng ${index + 2} có dữ liệu thừa.`);
    const entry = Object.fromEntries(config.fields.map((field, fieldIndex) => [
      field.key, valueFor(field, indices[fieldIndex] < 0 ? "" : row[indices[fieldIndex]], points, index + 2)
    ]));
    if (["equipment", "fire_team_equipment"].includes(type)) {
      if (entry.valid_months && !entry.issued_on) throw new Error(`Dòng ${index + 2}: cần ngày kiểm định / nạp gần nhất khi có thời hạn.`);
      if (entry.valid_months) {
        const calculated = calculateExpiry(entry.issued_on, entry.valid_months);
        if (!calculated || (entry.expires_on && entry.expires_on !== calculated)) throw new Error(`Dòng ${index + 2}: ngày hết hạn không khớp ngày kiểm định và thời hạn.`);
        entry.expires_on = calculated;
      }
    }
    return entry;
  });
}

export function communityCsv(type, items, points) {
  const config = communityTypes[type];
  const headers = config.fields.map((field) => field.label);
  const rows = items.map((item) => config.fields.map((field) => {
    if (field.type !== "point" && field.type !== "fireteam") return item[field.key] ?? "";
    const list = field.type === "point" ? points : points.fire_teams;
    const linkId = field.type === "point" ? item.point_id : item.team_id;
    const point = list.find((entry) => entry.id === linkId);
    if (!point) throw new Error(`Không tìm thấy ${field.type === "point" ? "điểm chữa cháy" : "tổ"} tương ứng. Hãy tải lại dữ liệu.`);
    return field.type === "point" ? point.address : point.name;
  }));
  return { headers, rows };
}

export function communityFormFields(type, fields) {
  const config = communityTypes[type];
  if (!config) throw new Error("Danh mục không hợp lệ.");
  const entry = Object.fromEntries(config.fields.map((field) => {
    const raw = String(fields[field.key] ?? "").trim();
    if (field.type === "point" || field.type === "fireteam") {
      if (!raw) throw new Error(`Phải chọn ${field.type === "point" ? "điểm chữa cháy" : "tổ"}.`);
      return [field.key, raw];
    }
    return [field.key, valueFor(field, raw, [], "biểu mẫu")];
  }));
  if (["equipment", "fire_team_equipment"].includes(type)) {
    if (entry.valid_months && !entry.issued_on) throw new Error("Cần ngày kiểm định / nạp gần nhất khi có thời hạn.");
    if (entry.valid_months) {
      const calculated = calculateExpiry(entry.issued_on, entry.valid_months);
      if (!calculated || (entry.expires_on && entry.expires_on !== calculated)) throw new Error("Ngày hết hạn không khớp ngày kiểm định và thời hạn.");
      entry.expires_on = calculated;
    }
  }
  return entry;
}

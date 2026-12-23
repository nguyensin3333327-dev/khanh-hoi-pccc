import { normalizeHeader, parseCsv } from "./csv.js";

const statuses = {
  unknown: "Chưa xác minh",
  working: "Còn hoạt động",
  not_working: "Không hoạt động"
};

function options(selected) {
  return Object.entries(statuses).map(([value, label]) =>
    `<option value="${value}"${selected === value ? " selected" : ""}>${label}</option>`
  ).join("");
}

function fields(item, esc) {
  return `<label>Địa chỉ<input name="address" data-coordinate-address maxlength="500" required value="${esc(item.address)}"></label>
    <label>Tình trạng<select name="status">${options(item.status)}</select></label>
    <label>Ghi chú<input name="notes" maxlength="1000" value="${esc(item.notes)}"></label>
    <p class="full" data-coordinate-status aria-live="polite">Tra cứu địa chỉ với Geoapify. Vị trí chỉ hiển thị trên bản đồ và cần xác minh thực địa.</p>`;
}

export function hydrantsPanel(items, esc) {
  return `<section class="panel" id="hydrants"><h2>Danh sách trụ nước (${items.length})</h2>
    <p>Chỉ quản trị viên được xem và sửa danh sách này. Tình trạng và vị trí cần được xác minh thực địa; không dùng để điều động.</p>
    <details class="action-details" data-remember="hydrant-add"><summary>+ Thêm trụ nước</summary>
    <form data-form="hydrant" class="form-grid">${fields({ address: "", status: "unknown", notes: "" }, esc)}<button>Thêm trụ nước</button></form></details>
    <details class="action-details" data-remember="hydrant-transfer"><summary>Nhập / xuất danh sách</summary><div class="csv-actions">
      <button type="button" data-export-hydrants>Xuất CSV</button><button type="button" data-xlsx-hydrants>Xuất Excel (.xlsx)</button>
      <form data-form="hydrant-import"><label>Nhập CSV hoặc XLSX trụ nước<input type="file" accept=".csv,.xlsx" required></label><button>Nhập danh sách</button></form>
    </div></details>
    <div class="item-list">${items.length ? items.map((item) => `<details class="item-details" data-remember="hydrant-${esc(item.id)}"><summary class="item-summary"><span><strong>${esc(item.address)}</strong><small>${esc(statuses[item.status] || "Chưa xác minh")}</small></span><span class="item-chevron" aria-hidden="true">›</span></summary>
      <form data-form="hydrant-update" data-id="${esc(item.id)}" class="form-grid">
      ${fields(item, esc)}<button>Lưu trụ nước</button></form>
      <button type="button" class="danger" data-delete-hydrant="${esc(item.id)}">Xóa trụ nước</button></details>`).join("") : "<p>Chưa có trụ nước nào.</p>"}</div></section>`;
}

export function hydrantsCsvRows(items) {
  return items.map((item) => [item.address, statuses[item.status] || "", item.notes]);
}

export function parseHydrantsCsv(text) {
  const { headers, rows } = parseCsv(text);
  if (rows.length > 500) throw new Error("Mỗi lần chỉ nhập tối đa 500 dòng dữ liệu.");
  if (headers.length > 20) throw new Error("Tệp có quá nhiều cột (tối đa 20).");
  const columns = headers.map(normalizeHeader);
  const addressIndex = columns.findIndex((column) => ["diachi", "address"].includes(column));
  const statusIndex = columns.findIndex((column) => ["tinhtrang", "status"].includes(column));
  const notesIndex = columns.findIndex((column) => ["ghichu", "notes"].includes(column));
  if (addressIndex < 0) throw new Error("Thiếu cột Địa chỉ.");
  return rows.map((row, index) => {
    const line = index + 2;
    if (row.length > headers.length && row.slice(headers.length).some((cell) => cell.trim())) {
      throw new Error(`Dòng ${line} có dữ liệu thừa ngoài tiêu đề.`);
    }
    const address = (row[addressIndex] || "").trim();
    const notes = notesIndex < 0 ? "" : (row[notesIndex] || "").trim();
    const rawStatus = statusIndex < 0 ? "" : normalizeHeader(row[statusIndex] || "");
    const choices = {
      "": "unknown", unknown: "unknown", chuaxacminh: "unknown",
      working: "working", conhoatdong: "working",
      notworking: "not_working", khonghoatdong: "not_working"
    };
    if (!address || address.length > 500 || notes.length > 1000) {
      throw new Error(`Dòng ${line}: địa chỉ bắt buộc, tối đa 500 ký tự; ghi chú tối đa 1000 ký tự.`);
    }
    if (!Object.prototype.hasOwnProperty.call(choices, rawStatus)) {
      throw new Error(`Dòng ${line}: tình trạng phải là Chưa xác minh, Còn hoạt động hoặc Không hoạt động.`);
    }
    return { address, status: choices[rawStatus], notes };
  });
}

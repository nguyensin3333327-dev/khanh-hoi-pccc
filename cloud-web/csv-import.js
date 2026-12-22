import { normalizeHeader, parseCsv } from "./csv.js";
import { calculateExpiry } from "./records.js";

function readRows(text, aliases, required, maxColumns) {
  const { headers, rows } = parseCsv(text);
  if (headers.length > maxColumns) throw new Error(`Tệp có quá nhiều cột (tối đa ${maxColumns}).`);
  if (rows.length > 500) throw new Error("Mỗi lần chỉ nhập tối đa 500 dòng dữ liệu.");
  const normalized = headers.map(normalizeHeader);
  const columns = Object.fromEntries(Object.entries(aliases).map(([field, names]) => [
    field,
    normalized.findIndex((header) => names.includes(header))
  ]));
  const missing = required.filter((field) => columns[field] < 0);
  if (missing.length) throw new Error(`Thiếu cột bắt buộc: ${missing.join(", ")}.`);
  return rows.map((row, index) => {
    if (row.length > headers.length && row.slice(headers.length).some((cell) => cell.trim())) {
      throw new Error(`Dòng ${index + 2} có dữ liệu thừa ngoài tiêu đề.`);
    }
    return {
      line: index + 2,
      get: (field) => columns[field] < 0 ? "" : (row[columns[field]] || "").trim()
    };
  });
}

export function parseFacilityCsv(text, existingFacilities = []) {
  const lines = readRows(text, {
    name: ["name", "ten", "tencoso", "facilityname"],
    address: ["address", "diachi", "diachicoso"],
    facility_type: ["facilitytype", "loaihinh", "loaihinhcoso", "type"],
    owner_name: ["owner", "ownername", "chucoso", "chutencoso"],
    phone: ["phone", "sodienthoai", "dienthoai", "sdt"]
  }, ["name", "address"], 20);
  const imported = [];
  const seen = new Set(existingFacilities.map((item) => `${item.name.trim().toLocaleLowerCase("vi")}|${item.address.trim().toLocaleLowerCase("vi")}`));
  for (const { get, line } of lines) {
    const facility = {
      name: get("name"),
      address: get("address"),
      facility_type: get("facility_type"),
      owner_name: get("owner_name"),
      phone: get("phone").replace(/^'(?=\+\d)/, "")
    };
    if (!facility.name || facility.name.length > 200 || !facility.address || facility.address.length > 500 ||
        facility.facility_type.length > 200 || facility.owner_name.length > 200 || facility.phone.length > 40) {
      throw new Error(`Dòng ${line}: tên cơ sở và địa chỉ là bắt buộc (tối đa 200/500 ký tự).`);
    }
    const key = `${facility.name.toLocaleLowerCase("vi")}|${facility.address.toLocaleLowerCase("vi")}`;
    if (seen.has(key)) throw new Error(`Dòng ${line}: cơ sở trùng tên và địa chỉ với dữ liệu hiện có hoặc trong tệp.`);
    seen.add(key);
    imported.push(facility);
  }
  if (!imported.length) throw new Error("Không có dòng cơ sở hợp lệ để nhập.");
  return imported;
}

export function parseRecordCsv(text, facilityId, kind) {
  const lines = readRows(text, {
    name: ["name", "ten", "tennoidung", "noidung"],
    details: ["details", "chitiet", "mota"],
    expires_on: ["expireson", "ngayhethan", "han"],
    quantity: ["quantity", "soluong"],
    issued_on: ["issuedon", "ngaylap", "ngaylaphoso"],
    valid_months: ["validmonths", "thoihanthang"]
  }, ["name"], 10);
  return lines.map(({ get, line }) => {
    const name = get("name");
    const details = get("details");
    const expires_on = get("expires_on") || null;
    if (!name || name.length > 250 || details.length > 1000) throw new Error(`Dòng ${line}: tên là bắt buộc (tối đa 250 ký tự) và chi tiết tối đa 1000 ký tự.`);
    if (expires_on) {
      const date = new Date(`${expires_on}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expires_on) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== expires_on) {
        throw new Error(`Dòng ${line}: ngày hết hạn phải theo định dạng YYYY-MM-DD.`);
      }
    }
    const record = { facility_id: facilityId, kind, name, details, expires_on };
    if (kind === "device") {
      const quantity = get("quantity");
      if (quantity && (!/^\d+$/.test(quantity) || !Number.isSafeInteger(Number(quantity)) || Number(quantity) > 1000000)) {
        throw new Error(`Dòng ${line}: số lượng phải là số nguyên từ 0 đến 1000000.`);
      }
      record.quantity = quantity ? Number(quantity) : null;
    }
    if (kind === "document") {
      const issued = get("issued_on");
      const months = get("valid_months");
      if (issued && !calculateExpiry(issued, 1)) throw new Error(`Dòng ${line}: ngày lập phải theo định dạng YYYY-MM-DD.`);
      if (months && (!issued || !calculateExpiry(issued, months))) throw new Error(`Dòng ${line}: thời hạn từ 1 đến 1200 tháng và cần có ngày lập hợp lệ.`);
      if (months && expires_on && calculateExpiry(issued, months) !== expires_on) {
        throw new Error(`Dòng ${line}: ngày hết hạn không khớp ngày lập và thời hạn.`);
      }
      record.issued_on = issued || null;
      record.valid_months = months ? Number(months) : null;
      if (months) record.expires_on = calculateExpiry(issued, months);
    }
    return record;
  });
}

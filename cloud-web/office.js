import { readSheet } from "read-excel-file/browser";
import writeExcelFile from "write-excel-file/browser";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { unzipSync } from "fflate";
import { normalizeHeader } from "./csv.js";

export function spreadsheetRowsToCsv(rows) {
  if (!Array.isArray(rows) || rows.length < 2) throw new Error("Bảng cần có dòng tiêu đề và ít nhất một dòng dữ liệu.");
  if (rows.length > 501 || rows.some((row) => row.length > 20)) throw new Error("Bảng tối đa 500 dòng dữ liệu và 20 cột.");
  const phoneColumns = rows[0].map((cell) => ["sodienthoai", "dienthoai", "sdt", "phone"].includes(normalizeHeader(cell ?? "")));
  return rows.map((row, rowIndex) => row.map((cell, columnIndex) => {
    if (rowIndex > 0 && phoneColumns[columnIndex] && typeof cell === "number") {
      throw new Error(`Dòng ${rowIndex + 1}: định dạng cột số điện thoại là văn bản trong Excel để không mất số 0 đầu.`);
    }
    let text;
    if (cell == null) text = "";
    else if (cell instanceof Date) {
      if (!Number.isFinite(cell.valueOf())) throw new Error(`Dòng ${rowIndex + 1}: ngày không hợp lệ.`);
      text = cell.toISOString().slice(0, 10);
    } else if (["string", "number", "boolean"].includes(typeof cell)) text = String(cell);
    else throw new Error(`Dòng ${rowIndex + 1}: ô dữ liệu không được hỗ trợ.`);
    return `"${text.replace(/"/g, '""')}"`;
  }).join(",")).join("\r\n");
}

export async function readSpreadsheet(file) {
  if (/\.xlsx$/i.test(file.name)) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let total = 0;
    let entries = 0;
    const names = new Set();
    unzipSync(bytes, { filter: (entry) => {
      entries += 1;
      total += entry.originalSize;
      if (entries > 256 || entry.originalSize > 8_000_000 || total > 20_000_000 || names.has(entry.name)) {
        throw new Error("Tệp Excel có nội dung giải nén quá lớn hoặc trùng tên mục.");
      }
      names.add(entry.name);
      return false;
    } });
    const rows = await readSheet(bytes, { worker: false });
    return spreadsheetRowsToCsv(rows);
  }
  if (/\.csv$/i.test(file.name)) return file.text();
  throw new Error("Chỉ hỗ trợ tệp CSV hoặc XLSX.");
}

export async function spreadsheetBlob(headers, rows) {
  const data = [headers, ...rows].map((row) => row.map((value) => String(value ?? "")));
  return writeExcelFile(data, { worker: false }).toBlob();
}

export function facilityDocument(facility, records) {
  const p = (text, bold = false) => new Paragraph({ children: [new TextRun({ text, bold })] });
  const lines = [
    p("TỔNG HỢP THÔNG TIN CƠ SỞ PCCC", true),
    p("Tài liệu tham khảo, không phải biên bản kiểm tra chính thức."),
    p(`Tên cơ sở: ${facility.name || ""}`),
    p(`Địa chỉ: ${facility.address || ""}`),
    p(`Loại hình: ${facility.facility_type || ""}`),
    p(`Chủ cơ sở: ${facility.owner_name || ""}`),
    p(`Số điện thoại: ${facility.phone || ""}`)
  ];
  const names = { device: "Thiết bị PCCC", document: "Hồ sơ PCCC", employee: "Nhân viên", team: "Đội PCCC cơ sở" };
  for (const [kind, label] of Object.entries(names)) {
    lines.push(p(label, true));
    for (const item of records.filter((entry) => entry.facility_id === facility.id && entry.kind === kind)) {
      lines.push(p(`${item.name}${item.details ? ` · ${item.details}` : ""}${item.quantity != null ? ` · Số lượng: ${item.quantity}` : ""}${item.issued_on ? ` · Ngày lập: ${item.issued_on}` : ""}${item.valid_months ? ` · Thời hạn: ${item.valid_months} tháng` : ""}${item.expires_on ? ` · Hết hạn: ${item.expires_on}` : ""}`));
    }
  }
  return new Document({ sections: [{ children: lines }] });
}

export async function facilityDocumentBlob(facility, records) {
  return Packer.toBlob(facilityDocument(facility, records));
}

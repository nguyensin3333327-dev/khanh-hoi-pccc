import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeCsv, normalizeHeader, parseCsv } from "./csv.js";

test("parses UTF-8 CSV with BOM, quotes, embedded line breaks, and CRLF", () => {
  assert.deepEqual(parseCsv('\uFEFFTên cơ sở,Địa chỉ,Ghi chú\r\n"A, B","Đường ""A""\nQuận 1",Có\r\n'), {
    headers: ["Tên cơ sở", "Địa chỉ", "Ghi chú"],
    rows: [["A, B", 'Đường "A"\nQuận 1', "Có"]]
  });
});

test("parses semicolon-delimited files from regional spreadsheet settings", () => {
  assert.deepEqual(parseCsv("Tên cơ sở;Địa chỉ\nNhà trọ A;12 Đường X"), {
    headers: ["Tên cơ sở", "Địa chỉ"],
    rows: [["Nhà trọ A", "12 Đường X"]]
  });
});

test("rejects malformed or ambiguous CSV headers", () => {
  assert.throws(() => parseCsv("Tên,Tên\nA,B"), /bị trùng/);
  assert.throws(() => parseCsv('Tên,Ghi chú\nA,"chưa đóng'), /chưa đóng/);
  assert.throws(() => parseCsv('Tên,Ghi chú\n"A"x,B'), /sau dấu ngoặc kép/);
  assert.throws(() => parseCsv("Tên,\nA,B"), /để trống/);
});

test("normalizes Vietnamese column names", () => {
  assert.equal(normalizeHeader("Địa chỉ cơ sở"), "diachicoso");
  assert.equal(normalizeHeader("Số điện thoại"), "sodienthoai");
});

test("quotes CSV exports and neutralizes spreadsheet formulas", () => {
  const csv = encodeCsv(["Tên", "Ghi chú"], [["Cơ sở, A", '=HYPERLINK("https://example.invalid")']]);
  assert.equal(csv, '\uFEFF"Tên","Ghi chú"\r\n"Cơ sở, A","\'=HYPERLINK(""https://example.invalid"")"');
});

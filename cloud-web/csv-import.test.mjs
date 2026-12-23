import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFacilityCsv, parseRecordCsv } from "./csv-import.js";

test("imports a facility with required identity and optional fields left blank", () => {
  assert.deepEqual(parseFacilityCsv("Tên cơ sở,Địa chỉ,Loại hình\nNhà trọ A,12 Đường X,Nhà trọ"), [
    { name: "Nhà trọ A", address: "12 Đường X", facility_type: "Nhà trọ", owner_name: "", phone: "" }
  ]);
});

test("restores spreadsheet-protected international phone numbers", () => {
  const entries = parseFacilityCsv("Tên cơ sở,Địa chỉ,Số điện thoại\nNhà trọ A,12 Đường X,'+84912345678");
  assert.equal(entries[0].phone, "+84912345678");
});

test("rejects incomplete or duplicate facilities without partially accepting the file", () => {
  assert.throws(() => parseFacilityCsv("Tên cơ sở,Địa chỉ\nNhà A,12 X\nNhà B,"), /Dòng 3/);
  assert.throws(() => parseFacilityCsv("Tên cơ sở,Địa chỉ\nNhà A,12 X", [{ name: "Nhà A", address: "12 X" }]), /trùng/);
});

test("imports records with optional details and expiry", () => {
  assert.deepEqual(parseRecordCsv("Tên / nội dung,Chi tiết,Ngày hết hạn\nBình chữa cháy,,", "facility-1", "device"), [
    { facility_id: "facility-1", kind: "device", name: "Bình chữa cháy", details: "", expires_on: null, device_type: "", quantity: null }
  ]);
});

test("imports device quantities and computes document expiry from validity", () => {
  const devices = parseRecordCsv("Tên,Loại thiết bị,Số lượng\nBình,Bình chữa cháy bột,4", "f", "device");
  assert.equal(devices[0].quantity, 4);
  assert.equal(devices[0].device_type, "Bình chữa cháy bột");
  const documents = parseRecordCsv("Tên,Ngày lập,Thời hạn (tháng)\nHồ sơ,2024-01-31,1", "f", "document");
  assert.equal(documents[0].expires_on, "2024-02-29");
  assert.equal(documents[0].has_expiry, true);
  assert.throws(() => parseRecordCsv("Tên,Ngày lập,Thời hạn (tháng),Ngày hết hạn\nHồ sơ,2024-01-31,1,2024-03-01", "f", "document"), /không khớp/);
  assert.equal(parseRecordCsv("Tên,Có thời hạn,Ngày lập\nHồ sơ,Không,2024-01-31", "f", "document")[0].has_expiry, false);
  assert.throws(() => parseRecordCsv("Tên,Có thời hạn\nHồ sơ,Có", "f", "document"), /cần ngày hết hạn/);
});

test("rejects invalid expiry dates and oversized imports", () => {
  assert.throws(() => parseRecordCsv("Tên,Ngày hết hạn\nBình,2026-02-31", "f", "device"), /YYYY-MM-DD/);
  const tooManyRows = `Tên\n${Array.from({ length: 501 }, (_, index) => `Mục ${index}`).join("\n")}`;
  assert.throws(() => parseRecordCsv(tooManyRows, "f", "device"), /500 dòng/);
});

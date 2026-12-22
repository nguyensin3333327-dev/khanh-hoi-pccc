import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFacilityCsv, parseRecordCsv } from "./csv-import.js";

test("imports a facility with required identity and optional fields left blank", () => {
  assert.deepEqual(parseFacilityCsv("Tên cơ sở,Địa chỉ,Loại hình\nNhà trọ A,12 Đường X,Nhà trọ"), [
    { name: "Nhà trọ A", address: "12 Đường X", facility_type: "Nhà trọ", owner_name: "", phone: "" }
  ]);
});

test("rejects incomplete or duplicate facilities without partially accepting the file", () => {
  assert.throws(() => parseFacilityCsv("Tên cơ sở,Địa chỉ\nNhà A,12 X\nNhà B,"), /Dòng 3/);
  assert.throws(() => parseFacilityCsv("Tên cơ sở,Địa chỉ\nNhà A,12 X", [{ name: "Nhà A", address: "12 X" }]), /trùng/);
});

test("imports records with optional details and expiry", () => {
  assert.deepEqual(parseRecordCsv("Tên / nội dung,Chi tiết,Ngày hết hạn\nBình chữa cháy,,", "facility-1", "device"), [
    { facility_id: "facility-1", kind: "device", name: "Bình chữa cháy", details: "", expires_on: null }
  ]);
});

test("rejects invalid expiry dates and oversized imports", () => {
  assert.throws(() => parseRecordCsv("Tên,Ngày hết hạn\nBình,2026-02-31", "f", "device"), /YYYY-MM-DD/);
  const tooManyRows = `Tên\n${Array.from({ length: 501 }, (_, index) => `Mục ${index}`).join("\n")}`;
  assert.throws(() => parseRecordCsv(tooManyRows, "f", "device"), /500 dòng/);
});

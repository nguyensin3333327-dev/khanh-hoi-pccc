import { test } from "node:test";
import assert from "node:assert/strict";
import { Packer } from "docx";
import { unzipSync, strFromU8 } from "fflate";
import { readSheet } from "read-excel-file/node";
import { facilityDocument, spreadsheetBlob, spreadsheetRowsToCsv } from "./office.js";
import { parseFacilityCsv } from "./csv-import.js";

test("Excel export is a real XLSX and preserves Vietnamese and phone text", async () => {
  const blob = await spreadsheetBlob(["Tên cơ sở", "Địa chỉ", "Số điện thoại"], [["Cơ sở An", "12 Đường X", "0123456789"]]);
  const rows = await readSheet(Buffer.from(await blob.arrayBuffer()));
  assert.deepEqual(rows[1], ["Cơ sở An", "12 Đường X", "0123456789"]);
  const imported = parseFacilityCsv(spreadsheetRowsToCsv(rows));
  assert.equal(imported[0].phone, "0123456789");
  assert.throws(() => spreadsheetRowsToCsv([["Tên cơ sở", "Địa chỉ", "Số điện thoại"], ["A", "B", 123456789]]), /văn bản/);
});

test("Word summary retains Unicode and identifies itself as non-official", async () => {
  const document = facilityDocument({ id: "f", name: "Cơ sở An", address: "Đường X" }, [
    { facility_id: "f", kind: "device", name: "Bình chữa cháy", quantity: 2 }
  ]);
  const parts = unzipSync(await Packer.toBuffer(document));
  const xml = strFromU8(parts["word/document.xml"]);
  assert.match(xml, /Cơ sở An/);
  assert.match(xml, /Bình chữa cháy/);
  assert.match(xml, /không phải biên bản kiểm tra chính thức/);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { facilityExpirySafety, facilitySafety, safetyOptions, safetyStatuses } from "./safety.js";

test("facility map uses recorded assessments and treats missing assessment as unknown", () => {
  assert.equal(facilitySafety({ safety_status: "safe" }), safetyStatuses.safe);
  assert.equal(facilitySafety({ safety_status: "warning" }), safetyStatuses.warning);
  assert.equal(facilitySafety({ safety_status: "unsafe" }), safetyStatuses.unsafe);
  assert.equal(facilitySafety({}), safetyStatuses.unknown);
  assert.match(safetyOptions("warning"), /value="warning" selected/);
});

test("facility map color prioritizes expired devices, then 30-day expiry, then admin warnings", () => {
  const facility = { id: "facility-1" };
  const records = [
    { facility_id: "facility-1", kind: "device", name: "Sắp hạn", expires_on: "2026-07-31" },
    { facility_id: "facility-1", kind: "document", name: "Hồ sơ", expires_on: "2026-07-01" },
    { facility_id: "other", kind: "device", name: "Cơ sở khác", expires_on: "2026-07-01" }
  ];
  assert.equal(facilityExpirySafety(facility, records, "2026-07-01").status, "warning");
  assert.equal(facilityExpirySafety(facility, records, "2026-07-02").expiringDevices[0].daysRemaining, 29);
  assert.equal(facilityExpirySafety(facility, records, "2026-08-01").status, "unsafe");
  assert.equal(facilityExpirySafety({ ...facility, safety_status: "unsafe" }, [], "2026-07-01").status, "unsafe");
  assert.equal(facilityExpirySafety({ ...facility, safety_status: "warning" }, [], "2026-07-01").status, "warning");
  assert.equal(facilityExpirySafety(facility, [], "2026-07-01").status, "safe");
  assert.equal(facilityExpirySafety(facility, [{ facility_id: "facility-1", kind: "device", name: "Chưa nhập hạn" }], "2026-07-01").undatedDevices[0].name, "Chưa nhập hạn");
});

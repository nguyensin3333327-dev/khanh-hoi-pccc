import { test } from "node:test";
import assert from "node:assert/strict";
import { facilitySafety, safetyOptions, safetyStatuses } from "./safety.js";

test("facility map uses recorded assessments and treats missing assessment as unknown", () => {
  assert.equal(facilitySafety({ safety_status: "safe" }), safetyStatuses.safe);
  assert.equal(facilitySafety({ safety_status: "warning" }), safetyStatuses.warning);
  assert.equal(facilitySafety({ safety_status: "unsafe" }), safetyStatuses.unsafe);
  assert.equal(facilitySafety({}), safetyStatuses.unknown);
  assert.match(safetyOptions("warning"), /value="warning" selected/);
});

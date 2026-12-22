import { test } from "node:test";
import assert from "node:assert/strict";
import { geocodeAddress } from "./geocode.js";

function result(overrides = {}) {
  return { country_code: "vn", result_type: "building", rank: { confidence: 1 }, lat: 10.76, lon: 106.70, formatted: "Test address", ...overrides };
}
function responder(results) {
  return async () => ({ ok: true, json: async () => ({ results }) });
}

test("maps approximate street or building results while flagging multiple matches", async () => {
  assert.deepEqual(await geocodeAddress("address", "test", responder([result()])), { lat: 10.76, lng: 106.70, matchedAddress: "Test address", multiple: false });
  assert.equal(await geocodeAddress("address", "test", responder([])), null);
  assert.equal((await geocodeAddress("address", "test", responder([result(), result()]))).multiple, true);
  assert.equal(await geocodeAddress("address", "test", responder([result({ rank: { confidence: 0.3 } })])), null);
  assert.ok(await geocodeAddress("address", "test", responder([result({ result_type: "street" })])));
  assert.equal(await geocodeAddress("address", "test", responder([result({ result_type: "city" })])), null);
  assert.equal(await geocodeAddress("address", "test", responder([result({ country_code: "us" })])), null);
  assert.equal(await geocodeAddress("address", "test", responder([result({ lat: NaN })])), null);
});

test("constructs a restricted geocoding query and surfaces service errors", async () => {
  await geocodeAddress("test address", "test-key", async (url) => {
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get("text"), "test address");
    assert.equal(parsed.searchParams.get("filter"), "countrycode:vn");
    assert.equal(parsed.searchParams.get("limit"), "2");
    return { ok: true, json: async () => ({ results: [] }) };
  });
  await assert.rejects(geocodeAddress("address", "test", async () => ({ ok: false, status: 429 })), /429/);
  await assert.rejects(geocodeAddress("address", "test", async () => ({ ok: true, json: async () => ({}) })), /không hợp lệ/);
});

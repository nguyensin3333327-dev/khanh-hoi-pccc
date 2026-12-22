import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("./legacy-sw-migration.js", import.meta.url), "utf8");

test("unregisters only the legacy root worker without clearing browser storage", async () => {
  let removed = 0;
  let otherRemoved = 0;
  let reloaded = 0;
  const legacy = { scriptURL: "https://example.test/service-worker.js" };
  const registrations = [
    { scope: "https://example.test/", active: legacy, unregister: async () => { removed += 1; return true; } },
    { scope: "https://example.test/other/", active: { scriptURL: "https://example.test/other/sw.js" }, unregister: async () => { otherRemoved += 1; return true; } }
  ];
  const context = {
    URL,
    navigator: { serviceWorker: { controller: legacy, getRegistrations: async () => registrations } },
    location: { origin: "https://example.test", reload: () => { reloaded += 1; } },
    console,
    document: { getElementById: () => { throw new Error("Unexpected error message"); } }
  };
  await vm.runInNewContext(source, context);
  assert.equal(removed, 1);
  assert.equal(otherRemoved, 0);
  assert.equal(reloaded, 1);
});

test("does not reload when there is no legacy worker", async () => {
  let reloaded = 0;
  await vm.runInNewContext(source, {
    URL,
    navigator: { serviceWorker: { controller: null, getRegistrations: async () => [] } },
    location: { origin: "https://example.test", reload: () => { reloaded += 1; } },
    console
  });
  assert.equal(reloaded, 0);
});

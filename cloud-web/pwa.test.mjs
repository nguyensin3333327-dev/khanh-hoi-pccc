import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const read = (file) => readFile(new URL(`./${file}`, import.meta.url), "utf8");

test("PWA manifest exposes an installable Vietnamese standalone app with platform icons", async () => {
  const manifest = JSON.parse(await read("manifest.webmanifest"));
  assert.equal(manifest.name, "Khánh Hội - Quản lý PCCC");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const icon of ["app-icon-180.png", "app-icon-192.png", "app-icon-512.png"]) {
    assert.ok((await readFile(new URL(`./${icon}`, import.meta.url))).length > 100);
  }
});

test("PWA service worker caches only same-origin static app files, never user or API data", async () => {
  const listeners = new Map();
  const cachedWrites = [];
  const fallback = { cached: true };
  const cache = {
    addAll: async (paths) => { cache.paths = paths; },
    match: async () => fallback,
    put: async (request) => { cachedWrites.push(request.url); }
  };
  const context = {
    URL,
    Promise,
    Set,
    fetch: async (request) => ({ ok: true, clone: () => ({}), url: request.url }),
    caches: {
      open: async () => cache,
      keys: async () => ["khanh-hoi-pccc-shell-old"],
      delete: async () => true
    },
    self: {
      location: { origin: "https://pccc.example" },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener: (type, listener) => listeners.set(type, listener)
    }
  };
  vm.runInNewContext(await read("pwa-service-worker.js"), context);
  let installWait;
  listeners.get("install")({ waitUntil: (promise) => { installWait = promise; } });
  await installWait;
  assert.ok(cache.paths.includes("/cloud-app.js"));
  assert.ok(cache.paths.includes("/manifest.webmanifest"));
  assert.ok(cache.paths.includes("/pccc-catalog.js"));
  assert.ok(!cache.paths.some((path) => path.includes("supabase") || path.includes("rest/v1")));

  let responsePromise;
  const staticRequest = { method: "GET", url: "https://pccc.example/cloud-app.js" };
  listeners.get("fetch")({ request: staticRequest, respondWith: (promise) => { responsePromise = promise; } });
  assert.equal((await responsePromise).url, staticRequest.url);
  assert.deepEqual(cachedWrites, [staticRequest.url]);

  let intercepted = false;
  listeners.get("fetch")({
    request: { method: "GET", url: "https://pccc.example/rest/v1/pccc_facilities" },
    respondWith: () => { intercepted = true; }
  });
  listeners.get("fetch")({
    request: { method: "GET", url: "https://giijtgbhcfmguubanexf.supabase.co/auth/v1/user" },
    respondWith: () => { intercepted = true; }
  });
  assert.equal(intercepted, false);
});

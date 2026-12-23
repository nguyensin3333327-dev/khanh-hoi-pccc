"use strict";

const CACHE_NAME = "khanh-hoi-pccc-shell-v1";
const STATIC_PATHS = new Set([
  "/",
  "/index.html",
  "/cloud-app.js",
  "/cloud-styles.css",
  "/cloud-leaflet.css",
  "/legacy-sw-migration.js",
  "/pwa-register.js",
  "/pccc-catalog.js",
  "/manifest.webmanifest",
  "/cong-an-hieu.webp",
  "/app-icon-180.png",
  "/app-icon-192.png",
  "/app-icon-512.png"
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll([...STATIC_PATHS]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("khanh-hoi-pccc-shell-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !STATIC_PATHS.has(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      throw error;
    }
  })());
});

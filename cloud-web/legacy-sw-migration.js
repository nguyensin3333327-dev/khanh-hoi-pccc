"use strict";

(async () => {
  if (!("serviceWorker" in navigator)) return;
  const isLegacyWorker = (worker) => {
    if (!worker?.scriptURL) return false;
    const url = new URL(worker.scriptURL);
    return url.origin === location.origin && url.pathname === "/service-worker.js";
  };
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const legacy = registrations.filter((registration) =>
      new URL(registration.scope).origin === location.origin &&
      new URL(registration.scope).pathname === "/" &&
      [registration.active, registration.waiting, registration.installing].some(isLegacyWorker)
    );
    const controlledByLegacy = isLegacyWorker(navigator.serviceWorker.controller);
    const removed = await Promise.all(legacy.map((registration) => registration.unregister()));
    if (controlledByLegacy && removed.some(Boolean)) location.reload();
  } catch (error) {
    console.error("Không thể cập nhật bộ nhớ trang cũ:", error);
    document.getElementById("message").textContent =
      "Không thể cập nhật trang cũ. Hãy liên hệ người quản trị để hỗ trợ.";
  }
})();

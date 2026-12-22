"use strict";

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/pwa-service-worker.js", { scope: "/" }).catch((error) => {
      console.error("Không thể cài bộ nhớ ứng dụng:", error);
      const message = document.getElementById("message");
      if (message) message.textContent = "Không bật được chế độ cài ứng dụng. Hãy tải lại trang hoặc liên hệ quản trị viên.";
    });
  });
}

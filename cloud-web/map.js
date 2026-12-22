import L from "leaflet";
import { geocodeAddress } from "./geocode.js";

const apiKey = __GEOAPIFY_BROWSER_KEY__;
const cache = new Map();
let activeMap;
let queue = Promise.resolve();

export function lookupAddress(address) {
  if (!apiKey) return Promise.reject(new Error("Chưa cấu hình khóa Geoapify. Liên hệ quản trị viên"));
  const key = address.trim();
  if (!key) return Promise.resolve(null);
  if (cache.has(key)) return cache.get(key);
  const request = queue.then(() => geocodeAddress(key, apiKey));
  queue = request.then(
    () => new Promise((resolve) => setTimeout(resolve, 250)),
    () => new Promise((resolve) => setTimeout(resolve, 250))
  );
  cache.set(key, request);
  request.catch(() => { if (cache.get(key) === request) cache.delete(key); });
  return request;
}

export function clearFacilityMap() {
  if (activeMap) activeMap.remove();
  activeMap = undefined;
}

export async function showFacilityMap(facilities, elements, records = []) {
  const { map: mapElement, status, locations } = elements;
  if (!mapElement || !status || !locations) return;
  try {
    if (!apiKey) throw new Error("Chưa cấu hình khóa Geoapify. Liên hệ quản trị viên");
    const map = L.map(mapElement).setView([10.7608, 106.703], 14);
    activeMap = map;
    let tileFailed = false;
    L.tileLayer("https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey={apiKey}", {
      apiKey,
      maxZoom: 20,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> | <a href="https://www.geoapify.com/">Geoapify</a>'
    }).on("tileerror", () => {
      tileFailed = true;
      if (status.isConnected) status.textContent = "Không tải được nền bản đồ; kiểm tra mạng, khóa Geoapify và hạn mức.";
    }).addTo(map);
    if (!facilities.length) {
      status.textContent = "Chưa có cơ sở để hiển thị.";
      return;
    }
    const points = [];
    let found = 0;
    let unresolved = 0;
    locations.replaceChildren();
    for (const facility of facilities) {
      if (!mapElement.isConnected) return;
      status.textContent = `Đang tìm vị trí: ${found + unresolved}/${facilities.length}`;
      const position = await lookupAddress(facility.address);
      if (!mapElement.isConnected) return;
      const row = document.createElement("div");
      row.className = "entry";
      const name = document.createElement("strong");
      name.textContent = facility.name;
      const details = document.createElement("small");
      if (position) {
        found++;
        const point = [position.lat, position.lng];
        points.push(point);
        const content = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = facility.name;
        const address = document.createElement("p");
        address.textContent = facility.address;
        content.append(heading, address);
        if (facility.owner_name || facility.facility_type) {
          const description = document.createElement("p");
          description.textContent = `Chủ cơ sở: ${facility.owner_name || "Chưa có"} · Loại hình: ${facility.facility_type || "Chưa có"}`;
          content.append(description);
        }
        for (const record of records.filter((item) => item.facility_id === facility.id && (item.kind === "device" || item.kind === "document"))) {
          const entry = document.createElement("p");
          entry.textContent = `${record.kind === "device" ? "Thiết bị" : "Hồ sơ"}: ${record.name}${record.details ? ` · ${record.details}` : ""}${record.expires_on ? ` · Hạn: ${record.expires_on}` : ""}`;
          content.append(entry);
        }
        L.circleMarker(point, { radius: 8, color: "#ffffff", weight: 2, fillColor: "#606a68", fillOpacity: 1 })
          .bindPopup(content).addTo(map);
        details.textContent = `${facility.address} · ${position.lat.toFixed(6)}, ${position.lng.toFixed(6)} · Gần đúng, cần xác minh${position.matchedAddress ? ` · Kết quả: ${position.matchedAddress}` : ""}${position.multiple ? " · Có nhiều kết quả" : ""}`;
      } else {
        unresolved++;
        details.textContent = `${facility.address} · Chưa xác định được vị trí chính xác`;
      }
      row.append(name, details);
      locations.append(row);
    }
    if (points.length === 1) map.setView(points[0], 16);
    else if (points.length > 1) map.fitBounds(points);
    status.textContent = tileFailed
      ? "Không tải được nền bản đồ; kiểm tra mạng, khóa Geoapify và hạn mức."
      : `Tìm thấy ${found}/${facilities.length} vị trí; ${unresolved} địa chỉ cần kiểm tra. Không dùng tọa độ chưa xác minh để điều động.`;
  } catch (error) {
    console.error("Không thể cập nhật bản đồ:", error);
    if (status.isConnected) status.textContent = `Không thể cập nhật bản đồ: ${error.message}. Cơ sở vẫn được lưu; hãy thử lại sau.`;
  }
}

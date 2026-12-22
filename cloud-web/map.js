import L from "leaflet";
import { geocodeAddress } from "./geocode.js";
import { facilitySafety, safetyStatuses } from "./safety.js";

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
export function resizeFacilityMap() {
  if (activeMap) activeMap.invalidateSize();
}

export async function showFacilityMap(facilities, elements, records = [], hydrants = []) {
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
    const entries = [
      ...facilities.map((facility) => ({ kind: "facility", item: facility })),
      ...hydrants.map((hydrant) => ({ kind: "hydrant", item: hydrant }))
    ];
    if (!entries.length) {
      status.textContent = "Chưa có cơ sở hoặc trụ nước để hiển thị.";
      return;
    }
    const points = [];
    let found = 0;
    let unresolved = 0;
    const counts = { ...Object.fromEntries(Object.keys(safetyStatuses).map((key) => [key, 0])), unavailable: 0 };
    for (const facility of facilities) {
      if (!Object.prototype.hasOwnProperty.call(facility, "safety_status")) counts.unavailable++;
      else counts[Object.prototype.hasOwnProperty.call(safetyStatuses, facility.safety_status) ? facility.safety_status : "unknown"]++;
    }
    locations.replaceChildren();
    for (const { kind, item } of entries) {
      if (!mapElement.isConnected) return;
      status.textContent = `Đang tìm vị trí: ${found + unresolved}/${entries.length}`;
      const position = await lookupAddress(item.address);
      if (!mapElement.isConnected) return;
      const row = document.createElement("div");
      row.className = "entry";
      const name = document.createElement("strong");
      name.textContent = kind === "facility" ? item.name : "Trụ nước";
      const details = document.createElement("small");
      if (position) {
        found++;
        const point = [position.lat, position.lng];
        points.push(point);
        const content = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = kind === "facility" ? item.name : "Trụ nước";
        const address = document.createElement("p");
        address.textContent = item.address;
        content.append(heading, address);
        if (kind === "hydrant") {
          const description = document.createElement("p");
          const statusNames = { unknown: "Chưa xác minh", working: "Còn hoạt động", not_working: "Không hoạt động" };
          description.textContent = `Tình trạng: ${statusNames[item.status] || "Chưa xác minh"}. Vị trí và tình trạng cần xác minh; không dùng để điều động.`;
          content.append(description);
        }
        if (kind === "facility" && (item.owner_name || item.facility_type)) {
          const description = document.createElement("p");
          description.textContent = `Chủ cơ sở: ${item.owner_name || "Chưa có"} · Loại hình: ${item.facility_type || "Chưa có"}`;
          content.append(description);
        }
        if (kind === "facility") {
          const assessment = document.createElement("p");
          assessment.textContent = Object.prototype.hasOwnProperty.call(item, "safety_status")
            ? `Đánh giá: ${facilitySafety(item).label}${item.safety_assessed_on ? ` · Ngày: ${item.safety_assessed_on}` : ""}. Đánh giá do quản trị viên nhập.`
            : "Không có thông tin đánh giá an toàn.";
          content.append(assessment);
        }
        for (const record of records.filter((record) => kind === "facility" && record.facility_id === item.id && (record.kind === "device" || record.kind === "document"))) {
          const entry = document.createElement("p");
          entry.textContent = `${record.kind === "device" ? "Thiết bị" : "Hồ sơ"}: ${record.name}${record.details ? ` · ${record.details}` : ""}${record.quantity != null ? ` · Số lượng: ${record.quantity}` : ""}${record.expires_on ? ` · Hạn: ${record.expires_on}` : ""}`;
          content.append(entry);
        }
        L.circleMarker(point, { radius: 8, color: "#ffffff", weight: 2, fillColor: kind === "hydrant" ? "#1674b9" : facilitySafety(item).color, fillOpacity: 1 })
          .bindPopup(content).addTo(map);
        details.textContent = `${item.address} · ${position.lat.toFixed(6)}, ${position.lng.toFixed(6)} · Gần đúng, cần xác minh${position.matchedAddress ? ` · Kết quả: ${position.matchedAddress}` : ""}${position.multiple ? " · Có nhiều kết quả" : ""}`;
      } else {
        unresolved++;
        details.textContent = `${item.address} · Chưa xác định được vị trí chính xác`;
      }
      row.append(name, details);
      locations.append(row);
    }
    if (points.length === 1) map.setView(points[0], 16);
    else if (points.length > 1) map.fitBounds(points);
    status.textContent = tileFailed
      ? "Không tải được nền bản đồ; kiểm tra mạng, khóa Geoapify và hạn mức."
      : `Tìm thấy ${found}/${entries.length} vị trí; ${unresolved} địa chỉ cần kiểm tra. Cơ sở: ${counts.safe} an toàn, ${counts.warning} sắp mất an toàn, ${counts.unsafe} mất an toàn, ${counts.unknown} chưa đánh giá${counts.unavailable ? `, ${counts.unavailable} không có thông tin đánh giá` : ""}. Không dùng tọa độ chưa xác minh để điều động.`;
  } catch (error) {
    console.error("Không thể cập nhật bản đồ:", error);
    if (status.isConnected) status.textContent = `Không thể cập nhật bản đồ: ${error.message}. Cơ sở vẫn được lưu; hãy thử lại sau.`;
  }
}

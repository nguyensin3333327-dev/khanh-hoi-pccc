import L from "leaflet";
import { geocodeAddress } from "./geocode.js";
import { facilityExpirySafety, safetyStatuses } from "./safety.js";

const apiKey = __GEOAPIFY_BROWSER_KEY__;
const cache = new Map();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let activeMap;
let queue = Promise.resolve();

export function lookupAddress(address) {
  if (!apiKey) return Promise.reject(new Error("Chưa cấu hình khóa Geoapify. Liên hệ quản trị viên."));
  const key = address.trim();
  if (!key) return Promise.resolve(null);
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  cache.delete(key);
  const request = queue.then(() => geocodeAddress(key, apiKey));
  queue = request.then(
    () => new Promise((resolve) => setTimeout(resolve, 250)),
    () => new Promise((resolve) => setTimeout(resolve, 250))
  );
  const entry = { promise: request, expiresAt: Date.now() + CACHE_TTL_MS };
  cache.set(key, entry);
  request.catch(() => { if (cache.get(key) === entry) cache.delete(key); });
  return request;
}

export function clearFacilityMap() {
  activeMap?.remove();
  activeMap = undefined;
  cache.clear();
}

export function resizeFacilityMap() {
  activeMap?.invalidateSize();
}

function addText(parent, tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function addPhotoLinks(parent, record, attachments, label, onRecordPhoto) {
  for (const photo of attachments.filter((entry) => entry.record_id === record.id)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.recordPhoto = photo.id;
    button.textContent = `${label} · ${new Date(photo.created_at).toLocaleDateString("vi-VN")}`;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      void onRecordPhoto(button);
    });
    parent.append(button);
  }
}

function facilityInfo(facility, records, attachments, canAssessEquipment, onRecordPhoto) {
  const content = document.createElement("div");
  content.className = "map-info-window";
  addText(content, "strong", facility.name);
  addText(content, "p", `Địa chỉ: ${facility.address}`);
  addText(content, "p", `Chủ cơ sở: ${facility.owner_name || "Chưa có thông tin"}`);
  addText(content, "p", `Loại hình: ${facility.facility_type || "Chưa có thông tin"}`);
  if (facility.phone) addText(content, "p", `Điện thoại: ${facility.phone}`);

  if (!canAssessEquipment) {
    addText(content, "p", "Tài khoản này không có quyền xem thiết bị và hồ sơ PCCC của cơ sở.");
    return content;
  }

  const facilityRecords = records.filter((record) => record.facility_id === facility.id);
  const deviceSafety = facilityExpirySafety(facility, facilityRecords);
  addText(content, "h3", "Thiết bị PCCC");
  if (deviceSafety.devices.length || deviceSafety.undatedDevices.length) {
    for (const device of [...deviceSafety.devices, ...deviceSafety.undatedDevices]) {
      const type = device.device_type ? `${device.device_type} · ` : "";
      const quantity = device.quantity == null ? "" : ` · Số lượng: ${device.quantity}`;
      const expiry = device.expires_on ? ` · Hết hạn: ${device.expires_on}` : " · Chưa có ngày hết hạn";
      addText(content, "p", `${type}${device.name}${quantity}${expiry}`);
    }
  } else {
    addText(content, "p", "Chưa khai báo thiết bị.");
  }

  addText(content, "h3", "Hồ sơ PCCC");
  const documents = facilityRecords.filter((record) => record.kind === "document");
  if (documents.length) {
    for (const record of documents) {
      const type = record.document_type ? ` · ${record.document_type}` : "";
      const expiry = record.has_expiry ? ` · Có thời hạn${record.expires_on ? ` đến ${record.expires_on}` : ""}` : " · Không có thời hạn";
      addText(content, "p", `${record.name}${type}${record.issued_on ? ` · Ngày lập: ${record.issued_on}` : ""}${expiry}`);
      if (record.details) addText(content, "p", record.details);
      addPhotoLinks(content, record, attachments, "Ảnh hồ sơ", onRecordPhoto);
    }
  } else {
    addText(content, "p", "Chưa khai báo hồ sơ.");
  }
  return content;
}

function hydrantInfo(hydrant) {
  const content = document.createElement("div");
  content.className = "map-info-window";
  addText(content, "strong", "Trụ nước");
  addText(content, "p", `Địa chỉ: ${hydrant.address}`);
  const statuses = { unknown: "Chưa xác minh", working: "Còn hoạt động", not_working: "Không hoạt động" };
  addText(content, "p", `Tình trạng: ${statuses[hydrant.status] || "Chưa xác minh"}. Cần xác minh thực địa; không dùng để điều động.`);
  return content;
}

export async function showFacilityMap(facilities, elements, records = [], hydrants = [], canAssessEquipment = true, recordAttachments = [], onRecordPhoto) {
  const { map: mapElement, status, locations } = elements;
  if (!mapElement || !status || !locations) return;
  try {
    if (!apiKey) throw new Error("Chưa cấu hình khóa Geoapify. Liên hệ quản trị viên.");
    const map = L.map(mapElement).setView([10.7608, 106.703], 14);
    activeMap = map;
    let tileFailed = false;
    L.tileLayer("https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey={apiKey}", {
      apiKey,
      maxZoom: 20,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> | <a href="https://www.geoapify.com/">Geoapify</a>'
    }).on("tileerror", () => {
      tileFailed = true;
      if (status.isConnected && activeMap === map) status.textContent = "Không tải được nền bản đồ; kiểm tra mạng, khóa Geoapify và hạn mức.";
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
    const counts = Object.fromEntries([...Object.keys(safetyStatuses), "unavailable"].map((key) => [key, 0]));
    for (const facility of facilities) counts[canAssessEquipment ? facilityExpirySafety(facility, records).status : "unknown"]++;
    locations.replaceChildren();

    for (const { kind, item } of entries) {
      if (!mapElement.isConnected || activeMap !== map) return;
      status.textContent = `Đang tìm vị trí: ${found + unresolved}/${entries.length}`;
      const position = await lookupAddress(item.address);
      if (!mapElement.isConnected || activeMap !== map) return;

      const row = document.createElement("div");
      row.className = "entry";
      addText(row, "strong", kind === "facility" ? item.name : "Trụ nước");
      const details = document.createElement("small");
      if (!position) {
        unresolved++;
        details.textContent = `${item.address} · Chưa tìm được vị trí; kiểm tra địa chỉ`;
        row.append(details);
        locations.append(row);
        continue;
      }

      found++;
      const point = [position.lat, position.lng];
      points.push(point);
      const safety = kind === "facility" && canAssessEquipment ? facilityExpirySafety(item, records) : null;
      L.circleMarker(point, {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: kind === "hydrant" ? "#1674b9" : safety?.color || safetyStatuses.unknown.color,
        fillOpacity: 1
      }).bindPopup(kind === "facility"
        ? facilityInfo(item, records, recordAttachments, canAssessEquipment, onRecordPhoto)
        : hydrantInfo(item)).addTo(map);
      details.textContent = `${item.address} · Đã hiển thị trên bản đồ; cần xác minh thực địa`;
      row.append(details);
      locations.append(row);
    }
    if (found === 1) map.setView(points[0], 16);
    else if (found > 1) map.fitBounds(points);

    status.textContent = tileFailed
      ? "Không tải được nền bản đồ; kiểm tra mạng, khóa Geoapify và hạn mức."
      : `OpenStreetMap · Tìm thấy ${found}/${entries.length} vị trí; ${unresolved} địa chỉ cần kiểm tra. Cơ sở: ${counts.safe} an toàn theo dữ liệu, ${counts.warning} cảnh báo, ${counts.unsafe} mất an toàn${canAssessEquipment ? "" : `, ${counts.unknown} chưa đủ quyền/dữ liệu`}. Tọa độ cần xác minh thực địa; không dùng để điều động.`;
  } catch (error) {
    console.error("Không thể cập nhật bản đồ:", error);
    if (status.isConnected) status.textContent = `Không thể tải bản đồ: ${error.message}`;
  }
}

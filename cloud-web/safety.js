export const safetyStatuses = {
  unknown: { label: "Chưa đánh giá", color: "#606a68" },
  safe: { label: "An toàn", color: "#148442" },
  warning: { label: "Sắp mất an toàn", color: "#c99200" },
  unsafe: { label: "Mất an toàn", color: "#c72d2d" }
};

export function facilitySafety(facility) {
  return safetyStatuses[facility.safety_status] || safetyStatuses.unknown;
}

export function facilityExpirySafety(facility, records, today = new Date()) {
  const day = typeof today === "string" ? today : [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");
  const dayNumber = Date.parse(`${day}T00:00:00Z`);
  const allDevices = records.filter((record) => record.facility_id === facility.id && record.kind === "device");
  const devices = allDevices.map((record) => {
    const expiryNumber = record.expires_on ? Date.parse(`${record.expires_on}T00:00:00Z`) : NaN;
    return Number.isFinite(expiryNumber)
      ? { ...record, daysRemaining: Math.ceil((expiryNumber - dayNumber) / 86400000) }
      : null;
  }).filter(Boolean);
  const expiredDevices = devices.filter((device) => device.daysRemaining < 0);
  const expiringDevices = devices.filter((device) => device.daysRemaining >= 0 && device.daysRemaining <= 30);
  const undatedDevices = allDevices.filter((record) => !record.expires_on || !Number.isFinite(Date.parse(`${record.expires_on}T00:00:00Z`)));
  const assessed = facility.safety_status === "unsafe" || expiredDevices.length
    ? "unsafe"
    : facility.safety_status === "warning" || expiringDevices.length
      ? "warning"
      : "safe";
  return { ...safetyStatuses[assessed], status: assessed, devices, expiredDevices, expiringDevices, undatedDevices };
}

export function safetyOptions(selected) {
  return Object.entries(safetyStatuses).map(([key, item]) =>
    `<option value="${key}"${key === selected ? " selected" : ""}>${item.label}</option>`
  ).join("");
}

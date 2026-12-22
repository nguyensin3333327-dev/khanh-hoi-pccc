export const safetyStatuses = {
  unknown: { label: "Chưa đánh giá", color: "#606a68" },
  safe: { label: "An toàn", color: "#148442" },
  warning: { label: "Sắp mất an toàn", color: "#c99200" },
  unsafe: { label: "Mất an toàn", color: "#c72d2d" }
};

export function facilitySafety(facility) {
  return safetyStatuses[facility.safety_status] || safetyStatuses.unknown;
}

export function safetyOptions(selected) {
  return Object.entries(safetyStatuses).map(([key, item]) =>
    `<option value="${key}"${key === selected ? " selected" : ""}>${item.label}</option>`
  ).join("");
}

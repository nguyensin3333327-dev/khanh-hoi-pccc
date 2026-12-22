const icons = {
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  facilities: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h2m2 0h2M9 14h2m2 0h2m-4 7v-4h2v4"/>',
  contacts: '<path d="M6 3h3l2 5-2 2c1 2 3 4 5 5l2-2 5 2v3c0 2-1 3-3 3C10 20 4 14 3 6c0-2 1-3 3-3z"/>',
  hydrants: '<path d="M9 21V9a3 3 0 0 1 6 0v12M7 21h10M8 11H5v4h3m8-4h3v4h-3M12 3v3m-2 0h4"/>',
  points: '<path d="M12 22s7-6.1 7-12a7 7 0 0 0-14 0c0 5.9 7 12 7 12z"/><path d="M12 7v6m-3-3h6"/>',
  equipment: '<path d="M9 8h6l1 3v9H8v-9zM10 8V5h4v3m-3-3V3h5m-6 11h4m-2-2v4"/>',
  team: '<path d="M16 21v-2a4 4 0 0 0-8 0v2m4-8a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7 8v-2a4 4 0 0 0-2-3.5M7 15.5A4 4 0 0 0 5 19v2"/>',
  officers: '<path d="M4 5h16v14H4zM8 16v-1a3 3 0 0 1 6 0v1m-3-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm5-3h2m-2 3h2"/>',
  incidents: '<path d="M12 3 2 21h20L12 3zm0 6v5m0 3v1"/>',
  inspections: '<path d="M8 4H5v17h14V4h-3M9 3h6v3H9zm0 8 2 2 4-4M9 17h6"/>',
  approvals: '<path d="M12 3 4 6v5c0 5 3.4 8.3 8 10 4.6-1.7 8-5 8-10V6zm-3 9 2 2 4-4"/>'
};

export function dashboardCards(role, counts) {
  const cards = [
    { id: "map", label: "Bản đồ số", detail: "Xem vị trí cơ sở và trụ nước" },
    { id: "facilities", label: "Cơ sở", count: counts.facilities, unit: "cơ sở" }
  ];
  if (role === "admin") cards.push(
    { id: "contacts", label: "Số điện thoại chủ cơ sở", count: counts.contacts, unit: "cơ sở có số" },
    { id: "hydrants", label: "Trụ nước", count: counts.hydrants, unit: "trụ nước" },
    { id: "points", label: "Điểm chữa cháy", count: counts.points, unit: "điểm" },
    { id: "equipment", label: "Thiết bị công cộng", count: counts.equipment, unit: "mục thiết bị" },
    { id: "team", label: "Tổ liên gia PCCC", count: counts.team, unit: "thành viên" },
    { id: "officers", label: "Cảnh sát khu vực", count: counts.officers, unit: "cán bộ" }
  );
  cards.push({ id: "incidents", label: "Sự cố", count: counts.reports, unit: "ghi nhận" });
  if (role !== "owner") cards.push({ id: "inspections", label: "Kiểm tra PCCC", count: counts.inspections, unit: "lịch kiểm tra" });
  if (role === "admin") cards.push({ id: "approvals", label: "Quản lý tài khoản", count: counts.profiles, unit: "tài khoản khác" });
  return cards;
}

export function dashboardCard(card) {
  const subtitle = card.count === undefined
    ? card.detail
    : `<strong class="dashboard-count">${card.count}</strong><span>${card.unit}</span>`;
  return `<button type="button" class="dashboard-card" data-open-page="${card.id}" aria-controls="page-${card.id}">
    <span class="dashboard-icon icon-${card.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[card.id]}</svg></span>
    <span class="dashboard-card-content"><span class="dashboard-card-title">${card.label}</span><span class="dashboard-card-subtitle">${subtitle}</span></span>
    <span class="dashboard-arrow" aria-hidden="true">›</span>
  </button>`;
}

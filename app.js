const PAGE_META = {
  map: { title: "Bản đồ an toàn PCCC", subtitle: "Tổng quan an toàn, cơ sở và điểm cấp nước trên địa bàn." },
  establishments: { title: "Danh sách cơ sở", subtitle: "Thông tin cơ sở, thiết bị và hồ sơ PCCC." },
  hydrants: { title: "Danh sách trụ nước", subtitle: "Theo dõi vị trí và tình trạng hoạt động của trụ nước." },
  publicPoints: { title: "Điểm chữa cháy công cộng", subtitle: "Thiết bị, tình trạng và hạn kiểm tra tại từng điểm." },
  groups: { title: "Tổ liên gia PCCC", subtitle: "Thông tin liên hệ của các thành viên tổ liên gia." },
  officers: { title: "Cảnh sát khu vực", subtitle: "Khu vực phụ trách và thông tin liên lạc." },
  checks: { title: "Kiểm tra PCCC", subtitle: "Lịch kiểm tra và kết quả trong bản mẫu." },
  fireAlerts: { title: "Cảnh báo cháy", subtitle: "Tiếp nhận tin báo mẫu và mở chỉ đường tham khảo cho xe chữa cháy." },
  accounts: { title: "Quản lý tài khoản", subtitle: "Mô phỏng yêu cầu cấp tài khoản và trạng thái phê duyệt." }
};

const DATA_FIELDS = {
  establishments: [
    ["name", "Tên cơ sở"], ["owner", "Chủ cơ sở"], ["type", "Loại hình"], ["address", "Địa chỉ"],
    ["safety", "Mức an toàn"], ["devices", "Thiết bị PCCC"], ["expiry", "Hạn gần nhất"], ["file", "Hồ sơ PCCC"]
  ],
  hydrants: [["address", "Địa chỉ"], ["status", "Tình trạng"], ["note", "Ghi chú"]],
  publicPoints: [["address", "Địa chỉ"], ["equipment", "Thiết bị"], ["expiry", "Hạn kiểm tra"], ["status", "Tình trạng"]],
  groups: [["name", "Tên tổ"], ["contact", "Đại diện"], ["phone", "Điện thoại"], ["address", "Địa chỉ"], ["members", "Số thành viên"], ["note", "Ghi chú"]],
  officers: [["name", "Họ và tên"], ["area", "Khu vực phụ trách"], ["phone", "Điện thoại"], ["note", "Ghi chú"]],
  checks: [["date", "Ngày kiểm tra"], ["place", "Cơ sở"], ["address", "Địa chỉ"], ["status", "Kết quả"], ["record", "Biên bản"]],
  fireAlerts: [["reportedAt", "Thời gian báo"], ["reporter", "Người báo"], ["business", "Cơ sở"], ["description", "Mô tả"], ["address", "Địa chỉ"], ["location", "Tọa độ GPS"], ["status", "Trạng thái"]],
  accounts: [["name", "Người yêu cầu"], ["business", "Cơ sở"], ["role", "Vai trò"], ["status", "Trạng thái"]]
};

const DATA_LABELS = {
  establishments: "cơ sở", hydrants: "trụ nước", publicPoints: "điểm chữa cháy",
  groups: "tổ liên gia", officers: "cán bộ", checks: "lịch kiểm tra", fireAlerts: "cảnh báo cháy", accounts: "yêu cầu tài khoản"
};

const SEED_DATA = {
  establishments: [
    { id: "cs-01", name: "Cơ sở Minh An (mẫu)", owner: "Nguyễn Văn A", type: "Kinh doanh dịch vụ", address: "Đường Tôn Đản, Khánh Hội", safety: "An toàn", devices: "Bình bột: 4; Bình CO₂: 2", expiry: "15/09/2026", file: "Hồ sơ mẫu · 12/03/2025", x: 28, y: 29 },
    { id: "cs-02", name: "Nhà trọ Bình Minh (mẫu)", owner: "Trần Thị B", type: "Nhà ở kết hợp kinh doanh", address: "Đường Hoàng Diệu, Khánh Hội", safety: "Sắp mất an toàn", devices: "Bình bột: 3; Đèn sự cố: 2", expiry: "08/01/2027", file: "Hồ sơ mẫu · 04/06/2025", x: 61, y: 36 },
    { id: "cs-03", name: "Kho hàng Phương Nam (mẫu)", owner: "Lê Văn C", type: "Kho hàng", address: "Đường Nguyễn Tất Thành, Khánh Hội", safety: "Mất an toàn", devices: "Bình bột: 2", expiry: "Đã hết hạn", file: "Chưa cập nhật", x: 43, y: 69 },
    { id: "cs-04", name: "Cửa hàng An Phúc (mẫu)", owner: "Phạm Thị D", type: "Bán lẻ", address: "Đường Khánh Hội, Khánh Hội", safety: "An toàn", devices: "Bình bột: 2; Chuông báo: 1", expiry: "19/11/2026", file: "Hồ sơ mẫu · 20/02/2025", x: 77, y: 57 }
  ],
  hydrants: [
    { id: "tn-01", address: "Góc Tôn Đản - Khánh Hội", status: "Hoạt động", note: "Kiểm tra định kỳ · mẫu", x: 36, y: 52 },
    { id: "tn-02", address: "Đường Hoàng Diệu, Khánh Hội", status: "Hoạt động", note: "Kiểm tra định kỳ · mẫu", x: 69, y: 24 },
    { id: "tn-03", address: "Đường Nguyễn Tất Thành, Khánh Hội", status: "Không hoạt động", note: "Cần kiểm tra · mẫu", x: 53, y: 82 }
  ],
  publicPoints: [
    { id: "cc-01", address: "Nhà sinh hoạt cộng đồng (mẫu)", equipment: "Bình chữa cháy: 2; Kìm cộng lực: 1", expiry: "30/08/2026", status: "Đang hoạt động" },
    { id: "cc-02", address: "Hẻm 42, Khánh Hội (mẫu)", equipment: "Bình chữa cháy: 2; Xà beng: 1", expiry: "12/12/2026", status: "Đang hoạt động" }
  ],
  groups: [
    { id: "tl-01", name: "Tổ liên gia 01 (mẫu)", contact: "Thành viên mẫu A", phone: "0900 000 101", address: "Khu vực đường Tôn Đản", members: "8", note: "Thông tin giả lập" },
    { id: "tl-02", name: "Tổ liên gia 02 (mẫu)", contact: "Thành viên mẫu B", phone: "0900 000 102", address: "Khu vực đường Hoàng Diệu", members: "6", note: "Thông tin giả lập" }
  ],
  officers: [
    { id: "cb-01", name: "Cán bộ mẫu A", area: "Khu vực Tôn Đản", phone: "0900 000 201", note: "Số điện thoại giả lập" },
    { id: "cb-02", name: "Cán bộ mẫu B", area: "Khu vực Hoàng Diệu", phone: "0900 000 202", note: "Số điện thoại giả lập" }
  ],
  checks: [
    { id: "kt-01", date: "25/06/2026", place: "Cơ sở Minh An (mẫu)", address: "Đường Tôn Đản, Khánh Hội", status: "Đã kiểm tra · mẫu", record: "Chưa tải" },
    { id: "kt-02", date: "02/07/2026", place: "Kho hàng Phương Nam (mẫu)", address: "Đường Nguyễn Tất Thành, Khánh Hội", status: "Đã lên lịch · mẫu", record: "Chưa tải" }
  ],
  fireAlerts: [],
  accounts: [
    { id: "tk-01", name: "Người dùng mẫu", business: "Cơ sở Minh An (mẫu)", role: "Chủ cơ sở", status: "Chờ duyệt" }
  ]
};

const STORAGE_KEY = "khanh-hoi-pccc-demo-v1";
let state = loadState();
let activePage = "map";
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      return Object.fromEntries(Object.keys(SEED_DATA).map((key) => [key, Array.isArray(saved[key]) ? saved[key] : [...SEED_DATA[key]]]));
    }
  } catch (error) {
    console.warn("Không đọc được dữ liệu bản mẫu đã lưu.", error);
  }
  return Object.fromEntries(Object.entries(SEED_DATA).map(([key, rows]) => [key, rows.map((row) => ({ ...row }))]));
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    showToast("Không lưu được dữ liệu trên thiết bị. Vui lòng kiểm tra dung lượng trình duyệt.");
    console.error("Không lưu được dữ liệu bản mẫu.", error);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function pageName(page) {
  return PAGE_META[page]?.title || "Bản đồ số";
}

function statusClass(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("mới báo") || text.includes("mất an toàn") || text.includes("không hoạt động") || text.includes("hết hạn")) return "red";
  if (text.includes("sắp") || text.includes("chờ") || text.includes("lịch") || text.includes("đang xử lý")) return "yellow";
  if (text.includes("an toàn") || text.includes("hoạt động") || text.includes("kiểm tra")) return "green";
  return "gray";
}

function safetyColor(value) {
  if (value === "An toàn") return "green";
  if (value === "Sắp mất an toàn") return "yellow";
  if (value === "Mất an toàn") return "red";
  return "gray";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

function render() {
  document.getElementById("breadcrumb").textContent = pageName(activePage);
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.page === activePage));
  const alertCount = state.fireAlerts.filter((alert) => alert.status !== "Đã xử lý").length;
  const alertBadge = document.getElementById("alertCount");
  alertBadge.textContent = alertCount;
  alertBadge.classList.toggle("hidden", alertCount === 0);
  document.getElementById("content").innerHTML = activePage === "map" ? renderMap() : activePage === "fireAlerts" ? renderFireAlerts() : renderList(activePage);
  bindPageActions();
}

function renderHeading(page) {
  const meta = PAGE_META[page];
  return `<div class="page-heading"><div><h1>${escapeHtml(meta.title)}</h1><p>${escapeHtml(meta.subtitle)}</p></div>
    <div class="heading-actions"><button class="button" data-action="import">⇧ Nhập CSV</button><button class="button" data-action="export">⇩ Xuất Excel/CSV</button><button class="button primary" data-action="add">＋ Thêm ${escapeHtml(DATA_LABELS[page])}</button></div></div>`;
}

function renderMap() {
  const establishments = state.establishments;
  const safetyCounts = establishments.reduce((counts, row) => {
    const key = safetyColor(row.safety);
    counts[key] += 1;
    return counts;
  }, { green: 0, yellow: 0, red: 0, gray: 0 });
  const hydrantsOn = state.hydrants.filter((row) => row.status === "Hoạt động").length;
  return `<div class="page-heading"><div><h1>Bản đồ an toàn PCCC</h1><p>Phường Khánh Hội · Dữ liệu minh họa, không phải bản đồ địa chính hoặc dữ liệu hiện trường.</p></div>
    <div class="heading-actions"><button class="button" data-action="reportFire">⚑ Báo cháy (demo)</button><a class="button primary" href="https://www.google.com/maps/search/?api=1&query=Ph%C6%B0%E1%BB%9Dng+Kh%C3%A1nh+H%E1%BB%99i%2C+TPHCM" target="_blank" rel="noopener noreferrer">↗ Mở Google Maps</a></div></div>
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-symbol blue">▦</div><div><div class="stat-label">Tổng cơ sở</div><div class="stat-value">${establishments.length}</div></div></div>
      <div class="stat-card"><div class="stat-symbol green">●</div><div><div class="stat-label">Đang an toàn</div><div class="stat-value">${safetyCounts.green}</div></div></div>
      <div class="stat-card"><div class="stat-symbol yellow">●</div><div><div class="stat-label">Cần theo dõi</div><div class="stat-value">${safetyCounts.yellow}</div></div></div>
      <div class="stat-card"><div class="stat-symbol red">◉</div><div><div class="stat-label">Trụ nước hoạt động</div><div class="stat-value">${hydrantsOn}<small style="font-size:10px;font-weight:500;color:#718295"> / ${state.hydrants.length}</small></div></div></div>
    </div>
    <div class="map-layout">
      <section class="panel">
        <div class="panel-header"><div><h2>Sơ đồ địa bàn</h2><p>Chọn điểm để xem thông tin cơ sở mẫu.</p></div><div class="legend"><span><i style="background:#36a573"></i>An toàn</span><span><i style="background:#e9af42"></i>Sắp mất an toàn</span><span><i style="background:#d95d54"></i>Mất an toàn</span><span><i style="background:#4386be"></i>Trụ nước</span></div></div>
        <div class="map-canvas">
          <div class="map-river"></div><div class="map-road"></div>
          <span class="map-label one">TÔN ĐẢN</span><span class="map-label two">HOÀNG DIỆU</span><span class="map-label three">NGUYỄN TẤT THÀNH</span>
          ${establishments.map((row) => `<button class="map-point ${safetyColor(row.safety)}" style="left:${row.x || 50}%;top:${row.y || 50}%" title="${escapeHtml(row.name)}" aria-label="Xem ${escapeHtml(row.name)}" data-detail="${escapeHtml(row.id)}"></button>`).join("")}
          ${state.hydrants.map((row) => `<button class="map-point hydrant" style="left:${row.x || 50}%;top:${row.y || 50}%" title="Trụ nước: ${escapeHtml(row.address)}" aria-label="Xem trụ nước ${escapeHtml(row.address)}" data-hydrant="${escapeHtml(row.id)}"></button>`).join("")}
        </div>
        <div class="map-foot"><span>Vị trí hiển thị là điểm minh họa, chưa lấy tọa độ GPS.</span><a href="https://www.google.com/maps/search/?api=1&query=Ph%C6%B0%E1%BB%9Dng+Kh%C3%A1nh+H%E1%BB%99i%2C+TPHCM" target="_blank" rel="noopener noreferrer">Mở khu vực trên Google Maps ↗</a></div>
      </section>
      <div class="side-stack">
        ${renderActiveAlertSummary()}
        <section class="panel"><div class="panel-header"><div><h2>Cơ sở cần chú ý</h2><p>Trạng thái giả lập trong bản mẫu</p></div></div>
          ${establishments.filter((row) => row.safety !== "An toàn").map((row) => `<div class="list-row"><span class="status-dot ${safetyColor(row.safety)}"></span><div style="flex:1"><strong>${escapeHtml(row.name)}</strong><small>${escapeHtml(row.address)}</small></div><span class="badge ${safetyColor(row.safety)}">${escapeHtml(row.safety)}</span></div>`).join("") || `<div class="empty-state">Chưa có mục cần chú ý.</div>`}
        </section>
        <section class="panel"><div class="panel-header"><div><h2>Tiện ích nhanh</h2><p>Điều hướng tới dữ liệu liên quan</p></div></div>
          ${quickLink("establishments", "Danh sách cơ sở", `${establishments.length} cơ sở mẫu`, "▦")}
          ${quickLink("hydrants", "Trụ nước", `${state.hydrants.length} vị trí mẫu · ${hydrantsOn} hoạt động`, "◉")}
          ${quickLink("checks", "Lịch kiểm tra", `${state.checks.length} lịch mẫu`, "☷")}
          <div class="notice-card">Google Maps chỉ mở tuyến tham khảo. Không có điều phối xe chữa cháy hoặc gửi báo tin thật trong bản mẫu.</div>
        </section>
      </div>
    </div>`;
}

function renderActiveAlertSummary() {
  const active = state.fireAlerts.filter((alert) => alert.status !== "Đã xử lý");
  if (!active.length) return "";
  const latest = active[0];
  return `<section class="panel alert-summary"><div class="panel-header"><div><h2>⚑ CẢNH BÁO CHÁY ĐANG MỞ</h2><p>${active.length} tin báo chưa xử lý</p></div><button class="button small danger" data-goto="fireAlerts">Xem cảnh báo</button></div>
    <div class="list-row"><span class="status-dot red"></span><div><strong>${escapeHtml(latest.business || "Chưa rõ cơ sở")}</strong><small>${escapeHtml(latest.address || "Chưa có địa chỉ")} · ${escapeHtml(latest.description || "")}</small></div></div></section>`;
}

function renderFireAlerts() {
  const active = state.fireAlerts.filter((alert) => alert.status !== "Đã xử lý");
  const rows = state.fireAlerts.map((alert) => {
    const destination = alert.location || `${alert.address || ""}, Khánh Hội, TPHCM`;
    const route = alert.origin && destination.trim() ? googleDirectionsUrl(alert.origin, destination) : "";
    return `<article class="alert-card ${alert.status === "Đã xử lý" ? "resolved" : ""}">
      <div class="alert-card-head"><div><span class="badge ${statusClass(alert.status)}">${escapeHtml(alert.status || "Mới báo")}</span><span class="alert-time">${escapeHtml(formatAlertTime(alert.reportedAt))}</span></div>
        <strong>${escapeHtml(alert.business || "Chưa rõ cơ sở")}</strong></div>
      <div class="alert-description">${escapeHtml(alert.description || "Không có mô tả")}</div>
      <div class="alert-meta"><span>Địa điểm: ${escapeHtml(alert.address || "Chưa có địa chỉ")}</span><span>Người báo: ${escapeHtml(alert.reporter || "Chưa rõ")}</span>${alert.phone ? `<a href="tel:${escapeHtml(alert.phone)}">Gọi ${escapeHtml(alert.phone)}</a>` : ""}</div>
      ${alert.location ? `<div class="alert-location">GPS: ${escapeHtml(alert.location)}</div>` : ""}
      <div class="alert-actions">
        ${route ? `<a class="button primary" href="${route}" target="_blank" rel="noopener noreferrer">↗ Xem tuyến đường trên Google Maps</a>` : `<button class="button" data-origin-alert="${escapeHtml(alert.id)}">＋ Chọn điểm xuất phát để xem tuyến</button>`}
        ${alert.status !== "Đã xử lý" ? `<button class="button" data-ack-alert="${escapeHtml(alert.id)}">✓ Đã tiếp nhận</button><button class="button danger" data-resolve-alert="${escapeHtml(alert.id)}">Đã xử lý</button>` : ""}
      </div>
    </article>`;
  }).join("");
  return `<div class="page-heading"><div><h1>Cảnh báo cháy</h1><p>Tin báo được lưu và hiện trong giao diện demo trên thiết bị này.</p></div>
      <div class="heading-actions"><button class="button" data-action="export">⇩ Xuất CSV</button><button class="button primary" data-action="reportFire">⚑ Báo cháy</button></div></div>
    <div class="route-safety-note"><strong>Quy trình an toàn:</strong> Tin báo ở đây không gửi cho lực lượng chức năng. Khi có cháy thật, gọi 114. Tuyến Google Maps chỉ để tham khảo; người điều phối cần xác minh vị trí xe, hạn chế đường/hẻm và khả năng tiếp cận trước khi sử dụng.</div>
    <section class="panel alert-list-panel"><div class="panel-header"><div><h2>${active.length ? `Đang cần xử lý · ${active.length}` : "Chưa có cảnh báo đang mở"}</h2><p>${state.fireAlerts.length} tin báo trong bản mẫu</p></div></div>
      ${rows || `<div class="empty-state">Chưa có tin báo. Chọn “Báo cháy” để tạo một cảnh báo demo.</div>`}
    </section>
    <div class="route-disclaimer">Google Maps có thể hiển thị các tuyến thay thế nếu có. Bản mẫu không tính tuyến chuyên dụng cho xe chữa cháy, không xếp hạng độ an toàn và không tự chọn tuyến.</div>`;
}

function formatAlertTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Thời gian chưa rõ" : date.toLocaleString("vi-VN");
}

function googleDirectionsUrl(origin, destination) {
  const params = new URLSearchParams({ api: "1", origin, destination, travelmode: "driving" });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function quickLink(page, title, description, symbol) {
  return `<button class="list-row" data-goto="${page}" style="width:100%;text-align:left;background:white;border:0;cursor:pointer"><span class="stat-symbol blue" style="width:30px;height:30px;flex-basis:30px;border-radius:7px;font-size:14px">${symbol}</span><div><strong>${title}</strong><small>${description}</small></div><span style="margin-left:auto;color:#93a2ae">›</span></button>`;
}

function renderList(page) {
  const fields = DATA_FIELDS[page];
  const rows = state[page] || [];
  const actions = page === "accounts" ? `<div class="panel-note">Phê duyệt chỉ mô phỏng giao diện; bản mẫu không tạo tài khoản thật hoặc áp dụng phân quyền bảo mật.</div>` : "";
  const tableRows = rows.map((row) => `<tr data-row="${escapeHtml(row.id)}">
      ${fields.map(([key, label]) => `<td>${key === "status" || key === "safety" ? `<span class="badge ${statusClass(row[key])}">${escapeHtml(row[key] || "—")}</span>` : escapeHtml(row[key] || "—")}</td>`).join("")}
      <td><div class="table-actions">${page === "accounts" && row.status === "Chờ duyệt" ? `<button class="link-button" data-approve="${escapeHtml(row.id)}">Duyệt demo</button>` : ""}<button class="link-button" data-view="${escapeHtml(row.id)}">Chi tiết</button><button class="link-button" data-delete="${escapeHtml(row.id)}" style="color:#c94b46">Xóa</button></div></td>
    </tr>`).join("");
  return `${renderHeading(page)}
    <section class="panel">
      <div class="toolbar"><label class="search-box"><span class="search-icon">⌕</span><input id="tableSearch" type="search" placeholder="Tìm trong danh sách..." aria-label="Tìm trong danh sách"></label>
        <span class="badge blue">${rows.length} mục</span><button class="button small" data-action="template">Tải mẫu CSV</button></div>
      <div class="table-wrap"><table><thead><tr>${fields.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}<th>Thao tác</th></tr></thead>
      <tbody id="tableBody">${tableRows || `<tr><td class="empty-state" colspan="${fields.length + 1}">Chưa có dữ liệu. Có thể thêm mới hoặc nhập một phần dữ liệu từ CSV.</td></tr>`}</tbody></table></div>
      ${actions}<div class="panel-note">Dữ liệu chỉ lưu trong trình duyệt hiện tại. CSV hỗ trợ nhập từng phần; ô trống được để trống, không tự xác minh thông tin.</div>
      ${page === "checks" ? `<div class="checklist"><span>Ngày kiểm tra</span><span>Cơ sở / địa chỉ</span><span>Kết quả</span><span>Ảnh biên bản demo</span><span>Mẫu kiểm tra chính thức: chưa tích hợp</span></div>` : ""}
    </section>`;
}

function bindPageActions() {
  document.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", () => handleAction(button.dataset.action)));
  document.querySelectorAll("[data-detail]").forEach((button) => button.addEventListener("click", () => showDetails("establishments", button.dataset.detail)));
  document.querySelectorAll("[data-hydrant]").forEach((button) => button.addEventListener("click", () => showDetails("hydrants", button.dataset.hydrant)));
  document.querySelectorAll("[data-goto]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.goto)));
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => showDetails(activePage, button.dataset.view)));
  document.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => deleteRecord(activePage, button.dataset.delete)));
  document.querySelectorAll("[data-approve]").forEach((button) => button.addEventListener("click", () => approveAccount(button.dataset.approve)));
  document.querySelectorAll("[data-origin-alert]").forEach((button) => button.addEventListener("click", () => setAlertOrigin(button.dataset.originAlert)));
  document.querySelectorAll("[data-ack-alert]").forEach((button) => button.addEventListener("click", () => updateAlertStatus(button.dataset.ackAlert, "Đang xử lý")));
  document.querySelectorAll("[data-resolve-alert]").forEach((button) => button.addEventListener("click", () => updateAlertStatus(button.dataset.resolveAlert, "Đã xử lý")));
  const search = document.getElementById("tableSearch");
  if (search) search.addEventListener("input", () => filterTable(search.value));
}

function navigate(page) {
  if (!PAGE_META[page]) return;
  activePage = page;
  document.getElementById("sidebar").classList.remove("open");
  render();
}

function handleAction(action) {
  if (action === "add") showForm(activePage);
  if (action === "import") chooseImport();
  if (action === "export") exportCsv(activePage);
  if (action === "template") downloadTemplate(activePage);
  if (action === "reportFire") showEmergencyForm();
}

function showForm(page) {
  const fields = getFormFields(page);
  const title = page === "accounts" ? "Tạo yêu cầu tài khoản (demo)" : `Thêm ${DATA_LABELS[page]}`;
  const controls = fields.map((field) => {
    const [key, label, type = "text", required = false] = field;
    const requiredAttr = required ? "required" : "";
    let input;
    if (type === "select") {
      const options = key === "safety" ? ["An toàn", "Sắp mất an toàn", "Mất an toàn"] : key === "status" && page === "hydrants" ? ["Hoạt động", "Không hoạt động"] : key === "status" && page === "accounts" ? ["Chờ duyệt", "Đã duyệt", "Từ chối"] : ["Đang hoạt động", "Cần kiểm tra"];
      input = `<select class="form-control" name="${key}" ${requiredAttr}><option value="">Chọn...</option>${options.map((option) => `<option>${option}</option>`).join("")}</select>`;
    } else if (type === "textarea") {
      input = `<textarea class="form-control" name="${key}" placeholder="${escapeHtml(label)}"></textarea>`;
    } else {
      input = `<input class="form-control" name="${key}" type="${type}" placeholder="${escapeHtml(label)}" ${requiredAttr}>`;
    }
    return `<label class="form-field ${type === "textarea" ? "full" : ""}">${escapeHtml(label)}${input}</label>`;
  }).join("");
  openDialog(`<div class="dialog-body"><h2>${escapeHtml(title)}</h2><p>Nhập thông tin mẫu. Các trường không bắt buộc có thể bổ sung sau.</p>
    <form id="recordForm"><div class="form-grid">${controls}</div><div class="dialog-actions"><button type="button" class="button" data-close>Hủy</button><button class="button primary" type="submit">Lưu bản mẫu</button></div></form></div>`);
  document.getElementById("recordForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const record = Object.fromEntries(fields.map(([key]) => [key, data[key] || ""]));
    record.id = `${page}-${Date.now()}`;
    if (page === "establishments") { record.x = 50; record.y = 50; record.safety ||= "Sắp mất an toàn"; }
    state[page].unshift(record);
    saveState();
    closeDialog();
    render();
    showToast("Đã lưu dữ liệu mẫu trên thiết bị này.");
  });
  bindDialogClose();
}

function getFormFields(page) {
  const byPage = {
    establishments: [["name", "Tên cơ sở", "text", true], ["owner", "Chủ cơ sở"], ["type", "Loại hình"], ["address", "Địa chỉ", "text", true], ["safety", "Mức an toàn", "select"], ["devices", "Thiết bị PCCC (tên, số lượng, hạn)", "textarea"], ["expiry", "Ngày hết hạn gần nhất"], ["file", "Hồ sơ PCCC / ngày lập", "text"]],
    hydrants: [["address", "Địa chỉ", "text", true], ["status", "Tình trạng", "select"], ["note", "Ghi chú", "textarea"]],
    publicPoints: [["address", "Địa chỉ", "text", true], ["equipment", "Thiết bị, số lượng, hạn", "textarea"], ["expiry", "Ngày hết hạn"], ["status", "Tình trạng", "select"]],
    groups: [["name", "Tên tổ"], ["contact", "Họ và tên đại diện"], ["phone", "Số điện thoại"], ["address", "Địa chỉ"], ["members", "Số thành viên"], ["note", "Ghi chú", "textarea"]],
    officers: [["name", "Họ và tên"], ["area", "Khu vực phụ trách"], ["phone", "Số điện thoại"], ["note", "Ghi chú", "textarea"]],
    checks: [["date", "Ngày kiểm tra", "date"], ["place", "Cơ sở"], ["address", "Địa chỉ kiểm tra"], ["status", "Kết quả / trạng thái"], ["record", "Tên tệp biên bản (demo)"]],
    accounts: [["name", "Người yêu cầu"], ["business", "Cơ sở"], ["role", "Vai trò"], ["status", "Trạng thái", "select"]]
  };
  return byPage[page] || [];
}

function openDialog(html) {
  document.getElementById("dialogContent").innerHTML = html;
  const dialog = document.getElementById("recordDialog");
  if (!dialog.open) dialog.showModal();
}

function closeDialog() {
  document.getElementById("recordDialog").close();
  document.getElementById("dialogContent").innerHTML = "";
}

function bindDialogClose() {
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", closeDialog));
}

function showDetails(page, id) {
  const record = state[page].find((item) => item.id === id);
  if (!record) return;
  const fields = DATA_FIELDS[page] || [];
  const details = fields.map(([key, label]) => `<div class="detail-item"><small>${escapeHtml(label)}</small><strong>${escapeHtml(record[key] || "Chưa cập nhật")}</strong></div>`).join("");
  const mapLink = page === "fireAlerts" && record.origin && record.address
    ? `<a class="button" href="${googleDirectionsUrl(record.origin, record.location || `${record.address}, Khánh Hội, TPHCM`)}" target="_blank" rel="noopener noreferrer">↗ Xem tuyến tham khảo</a>`
    : record.address ? `<a class="button" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(record.address + ", Khánh Hội, TPHCM")}" target="_blank" rel="noopener noreferrer">↗ Mở địa chỉ trên Google Maps</a>` : "";
  const extra = page === "establishments" ? `<div class="detail-item"><small>Sự cố PCCC</small><strong>Chưa có sự cố trong dữ liệu mẫu</strong></div><div class="detail-item"><small>Danh sách nhân viên / đội PCCC</small><strong>Chưa nhập</strong></div>` : "";
  openDialog(`<div class="dialog-body"><h2>${escapeHtml(record.name || record.place || record.address || "Chi tiết")}</h2><p>Thông tin mẫu · không phải hồ sơ xác thực</p><div class="detail-grid">${details}${extra}</div><div class="dialog-actions">${mapLink}<button class="button" data-close>Đóng</button></div></div>`);
  bindDialogClose();
}

function setAlertOrigin(id) {
  const alert = state.fireAlerts.find((item) => item.id === id);
  if (!alert) return;
  const origin = window.prompt("Nhập địa chỉ điểm xuất phát/trạm xe đã được điều phối xác nhận:");
  if (!origin?.trim()) return;
  alert.origin = origin.trim();
  saveState();
  render();
  showToast("Đã thêm điểm xuất phát demo. Hãy xác minh tuyến đường trước khi sử dụng.");
}

function updateAlertStatus(id, status) {
  const alert = state.fireAlerts.find((item) => item.id === id);
  if (!alert) return;
  alert.status = status;
  saveState();
  render();
  showToast(status === "Đã xử lý" ? "Đã đóng cảnh báo demo." : "Đã đánh dấu tiếp nhận demo.");
}

function deleteRecord(page, id) {
  const record = state[page].find((item) => item.id === id);
  if (!record || !window.confirm(`Xóa mục mẫu "${record.name || record.place || record.address || "này"}"?`)) return;
  state[page] = state[page].filter((item) => item.id !== id);
  saveState();
  render();
  showToast("Đã xóa mục mẫu.");
}

function approveAccount(id) {
  const account = state.accounts.find((item) => item.id === id);
  if (!account) return;
  account.status = "Đã duyệt (demo)";
  saveState();
  render();
  showToast("Đã cập nhật trạng thái demo; chưa tạo tài khoản thật.");
}

function filterTable(query) {
  const needle = query.trim().toLocaleLowerCase("vi");
  document.querySelectorAll("#tableBody tr[data-row]").forEach((row) => {
    row.classList.toggle("hidden", !row.textContent.toLocaleLowerCase("vi").includes(needle));
  });
}

function csvEscape(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(page) {
  const fields = DATA_FIELDS[page];
  const rows = state[page] || [];
  const csv = [fields.map(([, label]) => csvEscape(label)).join(","), ...rows.map((row) => fields.map(([key]) => csvEscape(row[key])).join(","))].join("\r\n");
  downloadFile(`khanh-hoi-${page}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
  showToast("Đã xuất CSV UTF-8 (BOM), có thể mở bằng Excel.");
}

function downloadTemplate(page) {
  const headers = DATA_FIELDS[page].map(([, label]) => csvEscape(label)).join(",");
  downloadFile(`mau-${page}.csv`, `\uFEFF${headers}\r\n`, "text/csv;charset=utf-8");
  showToast("Đã tải mẫu CSV với các cột có thể nhập.");
}

function downloadFile(filename, contents, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function chooseImport() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".csv,text/csv";
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = (await file.text()).replace(/^\uFEFF/, "");
      const count = importCsv(activePage, text);
      render();
      showToast(`Đã nhập ${count} dòng vào danh sách ${DATA_LABELS[activePage]}.`);
    } catch (error) {
      showToast(`Không thể nhập CSV: ${error.message}`);
    }
  });
  input.click();
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("Tệp có dấu ngoặc kép chưa đóng.");
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function importCsv(page, text) {
  const parsed = parseCsv(text);
  if (parsed.length < 2) throw new Error("CSV cần có dòng tiêu đề và ít nhất một dòng dữ liệu.");
  const fields = DATA_FIELDS[page];
  const header = parsed[0].map((value) => value.trim().toLocaleLowerCase("vi"));
  const indexes = fields.map(([key, label]) => header.findIndex((value) => value === key.toLocaleLowerCase("vi") || value === label.toLocaleLowerCase("vi")));
  if (!indexes.some((index) => index >= 0)) throw new Error("Không tìm thấy tiêu đề cột phù hợp. Hãy tải mẫu CSV của danh sách này.");
  let imported = 0;
  for (const values of parsed.slice(1)) {
    const record = Object.fromEntries(fields.map(([key], index) => [key, indexes[index] < 0 ? "" : (values[indexes[index]] || "").trim()]));
    if (!Object.values(record).some(Boolean)) continue;
    record.id = `${page}-import-${Date.now()}-${imported}`;
    if (page === "establishments" && !record.safety) record.safety = "Chưa đánh giá";
    if (page === "establishments") { record.x = 50; record.y = 50; }
    state[page].push(record);
    imported += 1;
  }
  if (!imported) throw new Error("Không có dòng dữ liệu hợp lệ để nhập.");
  saveState();
  return imported;
}

function showEmergencyForm() {
  const businessOptions = state.establishments.map((item) => `<option>${escapeHtml(item.name)}</option>`).join("");
  openDialog(`<div class="dialog-body"><h2>Báo cháy (demo)</h2><p>Tạo cảnh báo hiển thị ngay trong bản mẫu; không gửi đến lực lượng chức năng.</p>
    <form id="emergencyForm"><div class="form-grid">
      <label class="form-field">Cơ sở<select class="form-control" name="business"><option value="">Chưa rõ / ngoài danh sách</option>${businessOptions}</select></label>
      <label class="form-field">Người báo<input class="form-control" name="reporter" placeholder="Tên chủ cơ sở" required></label>
      <label class="form-field">Số điện thoại<input class="form-control" name="phone" type="tel" placeholder="Số liên hệ"></label>
      <label class="form-field">Loại / mô tả sự cố<input class="form-control" name="description" placeholder="Ví dụ: khói, chập điện..." required></label>
      <label class="form-field full">Địa chỉ xảy ra<input class="form-control" name="address" placeholder="Nhập địa chỉ đầy đủ" required></label>
      <label class="form-field full">Điểm xuất phát xe chữa cháy (có thể bổ sung sau)<input class="form-control" name="origin" placeholder="Địa chỉ đơn vị/trạm đã được điều phối xác nhận"></label>
      <label class="form-field full">Vị trí GPS (tùy chọn)<input class="form-control" name="location" id="gpsLocation" placeholder="Chưa lấy vị trí"></label>
      <div class="form-field full"><button type="button" class="button" id="getLocation">◎ Lấy vị trí trên thiết bị</button><small>Trình duyệt sẽ yêu cầu quyền vị trí sau khi bạn bấm.</small></div>
    </div><div class="dialog-actions"><button type="button" class="button" data-close>Hủy</button><button class="button primary">Gửi cảnh báo demo</button></div></form></div>`);
  document.getElementById("getLocation").addEventListener("click", () => {
    if (!navigator.geolocation) { showToast("Trình duyệt không hỗ trợ lấy GPS."); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => { document.getElementById("gpsLocation").value = `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`; },
      () => showToast("Không lấy được GPS. Kiểm tra quyền vị trí và kết nối an toàn HTTPS."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
  document.getElementById("emergencyForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    state.fireAlerts.unshift({
      id: `fire-${Date.now()}`,
      ...data,
      status: "Mới báo",
      reportedAt: new Date().toISOString()
    });
    saveState();
    closeDialog();
    navigate("fireAlerts");
    showToast("Đã tạo cảnh báo trên thiết bị này. Đây không phải báo động thật; khi có cháy, gọi 114.");
  });
  bindDialogClose();
}

document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.page)));
document.getElementById("mobileMenu").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("dismissBanner").addEventListener("click", () => document.querySelector(".demo-banner").classList.add("hidden"));
document.getElementById("rolePicker").addEventListener("change", (event) => showToast(`Đang xem vai trò "${event.target.value}" trong giao diện demo; không áp dụng quyền thật.`));
document.getElementById("recordDialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeDialog();
});
render();

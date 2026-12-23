export const deviceTypes = [
  ["powder_extinguisher", "Bình chữa cháy bột"],
  ["co2_extinguisher", "Bình chữa cháy CO₂"],
  ["foam_extinguisher", "Bình chữa cháy bọt"],
  ["water_extinguisher", "Bình chữa cháy gốc nước"],
  ["aerosol_extinguisher", "Bình chữa cháy sol-khí"],
  ["fire_hose", "Vòi chữa cháy"],
  ["fire_nozzle", "Lăng / vòi phun chữa cháy"],
  ["fire_cabinet", "Tủ chữa cháy"],
  ["hydrant", "Họng / trụ tiếp nước chữa cháy"],
  ["fire_pump", "Máy bơm chữa cháy"],
  ["alarm_panel", "Tủ trung tâm báo cháy"],
  ["smoke_detector", "Đầu báo khói"],
  ["heat_detector", "Đầu báo nhiệt"],
  ["manual_call_point", "Nút nhấn báo cháy"],
  ["alarm_bell", "Chuông / còi / đèn báo cháy"],
  ["sprinkler", "Đầu phun sprinkler"],
  ["other", "Khác"]
];

export const documentTypes = [
  ["PC01", "PC01 - Phiếu thông tin của cơ sở"],
  ["PC02", "PC02 - Biên bản tự kiểm tra PCCC"],
  ["PC04", "PC04 - Báo cáo kết quả công tác PCCC, CNCH"],
  ["internal_rule", "Nội quy PCCC, CNCH"],
  ["fire_team_decision", "Quyết định thành lập đội PCCC, CNCH cơ sở"],
  ["fire_plan", "Phương án chữa cháy, cứu nạn, cứu hộ"],
  ["training", "Hồ sơ huấn luyện, bồi dưỡng nghiệp vụ"],
  ["design_acceptance", "Hồ sơ thẩm định, nghiệm thu PCCC"],
  ["insurance", "Hồ sơ bảo hiểm cháy, nổ bắt buộc"],
  ["other", "Hồ sơ khác"]
];

export function catalogOptions(items, selected = "", includeBlank = false) {
  return `${includeBlank ? '<option value="">Chọn loại</option>' : ""}${items.map(([value, label]) =>
    `<option value="${value}"${selected === value ? " selected" : ""}>${label}</option>`
  ).join("")}`;
}

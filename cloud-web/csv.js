export function parseCsv(text) {
  const source = String(text).replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(source);
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        field += character;
      }
    } else if (character === '"' && field === "") {
      quoted = true;
    } else if (closedQuote && character !== delimiter && character !== "\n" && character !== "\r") {
      if (character !== " " && character !== "\t") throw new Error("Tệp CSV có nội dung sau dấu ngoặc kép đóng.");
    } else if (character === delimiter) {
      row.push(field);
      field = "";
      closedQuote = false;
    } else if (character === "\n" || character === "\r") {
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
      closedQuote = false;
      if (character === "\r" && source[index + 1] === "\n") index += 1;
    } else if (character === '"') {
      throw new Error("Tệp CSV có dấu ngoặc kép không hợp lệ.");
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("Tệp CSV chưa đóng dấu ngoặc kép.");
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("Tệp CSV cần có dòng tiêu đề và ít nhất một dòng dữ liệu.");

  const headers = rows[0].map((header) => header.trim());
  if (headers.some((header) => !header)) throw new Error("Tệp CSV có tiêu đề cột để trống.");
  const normalized = headers.map(normalizeHeader);
  if (new Set(normalized).size !== normalized.length) throw new Error("Tệp CSV có tiêu đề cột bị trùng.");
  return { headers, rows: rows.slice(1) };
}

function detectDelimiter(source) {
  let quoted = false;
  let commas = 0;
  let semicolons = 0;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character === '"' && quoted && source[index + 1] === '"') {
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (!quoted && (character === "\n" || character === "\r")) {
      break;
    } else if (!quoted && character === ",") {
      commas += 1;
    } else if (!quoted && character === ";") {
      semicolons += 1;
    }
  }
  return semicolons > commas ? ";" : ",";
}

export function normalizeHeader(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function encodeCsv(headers, rows) {
  const cell = (value) => {
    const text = String(value ?? "");
    const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return `\uFEFF${[headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`;
}

export function calculateExpiry(issuedOn, months) {
  const raw = String(months);
  const count = Number(raw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issuedOn) || !/^\d+$/.test(raw) || !Number.isInteger(count) || count < 1 || count > 1200) return null;
  const date = new Date(`${issuedOn}T00:00:00Z`);
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== issuedOn) return null;
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count + 1);
  date.setUTCDate(0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.getUTCFullYear() <= 9999 ? date.toISOString().slice(0, 10) : null;
}

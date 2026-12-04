export const ALLOWED_INTERVALS = new Set(["5", "15", "60", "240"]);
export const ALLOWED_EXCHANGES = new Set(["bybit", "binance"]);

export function isValidSymbol(value) {
  return typeof value === "string" && /^[A-Z0-9]{3,24}$/.test(value);
}

export function parseCsv(value, { fallback = [], max = 10, validate = () => true } = {}) {
  if (!value) return fallback;
  const values = [...new Set(String(value).split(",").map((v) => v.trim()).filter(Boolean))];
  if (values.length > max || values.some((v) => !validate(v))) throw new Error("INVALID_QUERY_PARAMETER");
  return values;
}

export function asPositiveInteger(value, fallback, min, max) {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error("INVALID_QUERY_PARAMETER");
  return n;
}

export function toIso(timestamp) {
  const n = Number(timestamp);
  return Number.isFinite(n) && n > 0 ? new Date(n).toISOString() : null;
}

export function envelope(data, { sources = [], quality = {} } = {}) {
  const now = new Date().toISOString();
  return { schema_version: "1.0.0", request_id: crypto.randomUUID(), generated_at: now, as_of: quality.as_of ?? now, data, sources, quality: { status: quality.status ?? "OK", completeness: quality.completeness ?? 1, missing_fields: quality.missing_fields ?? [], stale_fields: quality.stale_fields ?? [], warnings: quality.warnings ?? [] } };
}

export function errorEnvelope(code, message, retryable = false) {
  return { schema_version: "1.0.0", request_id: crypto.randomUUID(), generated_at: new Date().toISOString(), error: { code, message, retryable } };
}

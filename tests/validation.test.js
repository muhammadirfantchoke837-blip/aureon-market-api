import test from "node:test";
import assert from "node:assert/strict";
import { isValidSymbol, parseCsv, asPositiveInteger, envelope } from "../src/validation.js";

test("validates canonical USDT symbols safely", () => {
  assert.equal(isValidSymbol("BTCUSDT"), true);
  assert.equal(isValidSymbol("BTC/USDT"), false);
  assert.equal(isValidSymbol("BTCUSDT;DROP"), false);
  assert.equal(isValidSymbol(""), false);
});

test("CSV parser de-duplicates and enforces bounds", () => {
  assert.deepEqual(parseCsv("5,15,5", { max: 3, validate: (v) => ["5", "15"].includes(v) }), ["5", "15"]);
  assert.throws(() => parseCsv("5,15,60,240,1", { max: 4 }), /INVALID_QUERY_PARAMETER/);
});

test("integer query parser validates ranges", () => {
  assert.equal(asPositiveInteger("20", 10, 1, 50), 20);
  assert.throws(() => asPositiveInteger("0", 10, 1, 50), /INVALID_QUERY_PARAMETER/);
  assert.throws(() => asPositiveInteger("abc", 10, 1, 50), /INVALID_QUERY_PARAMETER/);
});

test("response envelope reports schema and quality", () => {
  const value = envelope({ ok: true }, { quality: { status: "DEGRADED", completeness: 0.5 } });
  assert.equal(value.schema_version, "1.0.0");
  assert.equal(value.quality.status, "DEGRADED");
  assert.equal(value.quality.completeness, 0.5);
  assert.ok(value.request_id);
});

import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = { AUREON_API_TOKEN: "x".repeat(40), ALLOWED_ORIGIN: "https://chat.openai.com" };
const request = (path, { method = "GET", token = null, origin = null, body = null } = {}) => new Request("https://aureon.test" + path, {
  method,
  headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(origin ? { origin } : {}), ...(body ? { "content-type": "application/json" } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {})
});

test("health is public and confirms no live-order routes", async () => {
  const response = await worker.fetch(request("/health"), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.exchange_access, "public-read-only");
  assert.equal(body.live_order_routes, false);
});

test("versioned API requires a valid bearer token", async () => {
  const response = await worker.fetch(request("/v1/market/universe"), env);
  assert.equal(response.status, 401);
});

test("wrong origin is rejected", async () => {
  const response = await worker.fetch(request("/v1/liquidity/heatmap", { token: env.AUREON_API_TOKEN, origin: "https://evil.example" }), env);
  assert.equal(response.status, 403);
});

test("heatmap is not fabricated without continuous collection", async () => {
  const response = await worker.fetch(request("/v1/liquidity/heatmap", { token: env.AUREON_API_TOKEN }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.status, "UNAVAILABLE");
  assert.equal(body.quality.status, "UNAVAILABLE");
});

test("paper execution remains disabled in foundation", async () => {
  const response = await worker.fetch(request("/v1/paper/orders/simulate", { method: "POST", token: env.AUREON_API_TOKEN, body: { symbol: "BTCUSDT" } }), env);
  assert.equal(response.status, 501);
  const body = await response.json();
  assert.equal(body.error.code, "PAPER_ENGINE_NOT_ENABLED");
});

test("batch detail requires one exchange and no more than four symbols", async () => {
  const response = await worker.fetch(request("/v1/market/batch-detail?exchange=bybit&symbols=BTCUSDT,ETHUSDT,SOLUSDT,BNBUSDT,DOGEUSDT", { token: env.AUREON_API_TOKEN }), env);
  assert.equal(response.status, 400);
});

test("missing allowed origin fails closed for browser requests", async () => {
  const response = await worker.fetch(request("/v1/liquidity/heatmap", { token: env.AUREON_API_TOKEN, origin: "https://chat.openai.com" }), { AUREON_API_TOKEN: env.AUREON_API_TOKEN });
  assert.equal(response.status, 403);
});

test("unknown endpoints do not fall through to exchange APIs", async () => {
  const response = await worker.fetch(request("/v1/exchange/order/create", { method: "POST", token: env.AUREON_API_TOKEN, body: { symbol: "BTCUSDT" } }), env);
  assert.equal(response.status, 404);
});


test("rejected cross-origin POST is blocked before any D1 mutation", async () => {
  let prepared = false;
  const db = {
    prepare() {
      prepared = true;
      return { bind() { return { async run() { return { success: true }; } }; } };
    }
  };
  const response = await worker.fetch(
    request("/v1/paper/decisions", { method: "POST", token: env.AUREON_API_TOKEN, origin: "https://evil.example", body: { decision: "WAIT", summary: "test" } }),
    { ...env, DB: db }
  );
  assert.equal(response.status, 403);
  assert.equal(prepared, false);
});

test("allowed origin receives CORS preflight headers", async () => {
  const response = await worker.fetch(
    new Request("https://aureon.test/v1/paper/decisions", { method: "OPTIONS", headers: { origin: env.ALLOWED_ORIGIN } }),
    env
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), env.ALLOWED_ORIGIN);
});

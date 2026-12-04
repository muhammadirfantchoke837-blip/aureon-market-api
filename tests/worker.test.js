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


test("MCP endpoint is publicly accessible for the market-data-only tool set", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  const names = body.result.tools.map((tool) => tool.name);
  assert.ok(names.includes("aureon_rank_usdt_perpetuals"));
  assert.equal(names.includes("aureon_get_paper_account"), false);
});

test("MCP initialize negotiates a supported stateless Streamable HTTP version", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + env.AUREON_API_TOKEN }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test-client", version: "1.0" } } }) }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.protocolVersion, "2025-03-26");
  assert.equal(body.result.capabilities.tools.listChanged, false);
});

test("MCP tools list contains only paper-safe and read-only tools", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json", "x-api-key": env.AUREON_API_TOKEN }, body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) }), env);
  const body = await response.json();
  const names = body.result.tools.map((tool) => tool.name);
  assert.ok(names.includes("aureon_rank_usdt_perpetuals"));
  assert.ok(names.includes("aureon_get_market_batch"));
  assert.ok(names.includes("aureon_log_paper_decision"));
  assert.equal(names.some((name) => /place.*order|live.*trade|withdraw/i.test(name)), false);
});


test("MCP endpoint allows unauthenticated discovery but exposes market-data tools only", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" })
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  const names = body.result.tools.map((tool) => tool.name);
  assert.ok(names.includes("aureon_rank_usdt_perpetuals"));
  assert.equal(names.includes("aureon_get_paper_account"), false);
  assert.equal(names.includes("aureon_log_paper_decision"), false);
});

test("MCP initialize and discovery expose tool capabilities", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + env.AUREON_API_TOKEN }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test-client", version: "1.0" } } }) }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.protocolVersion, "2025-03-26");
  assert.equal(body.result.capabilities.tools.listChanged, false);
});

test("MCP accepts the API key header used by remote connectors", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json", "x-api-key": env.AUREON_API_TOKEN }, body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  const names = body.result.tools.map((tool) => tool.name);
  assert.ok(names.includes("aureon_rank_usdt_perpetuals"));
  assert.ok(names.includes("aureon_get_market_batch"));
  assert.ok(names.includes("aureon_log_paper_decision"));
  assert.equal(names.some((name) => /place.*order|live.*trade|withdraw/i.test(name)), false);
});

test("MCP modern stateless server discovery responds", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", { method: "POST", headers: { "content-type": "application/json", "x-api-key": env.AUREON_API_TOKEN, "mcp-protocol-version": "2026-07-28", "mcp-method": "server/discover" }, body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "server/discover", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} } } }) }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.ok(body.result.supportedVersions.includes("2026-07-28"));
  assert.equal(body.result.resultType, "complete");
  assert.equal(body.result.cacheScope, "private");
});


test("public heatmap status route is unauthenticated, read-only and CORS accessible", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/public/v1/liquidity/heatmap-status", { headers: { origin: "https://random-site.example" } }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.status, "UNAVAILABLE");
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.match(response.headers.get("cache-control"), /public/);
});

test("public data surface does not expose paper account or mutation routes", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/public/v1/paper/account"), env);
  assert.equal(response.status, 404);
});


test("MCP tools/call can reach the internal health route", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.AUREON_API_TOKEN },
    body: JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "aureon_check_health", arguments: {} } })
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.isError, false);
  assert.match(body.result.content[0].text, /public-read-only/);
});


test("MCP current stateless tools/list requires per-request headers and metadata", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.AUREON_API_TOKEN,
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/list"
    },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 10, method: "tools/list",
      params: { _meta: {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientCapabilities": {},
        "io.modelcontextprotocol/clientInfo": { name: "test-client", version: "1.0.0" }
      } }
    })
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.resultType, "complete");
  assert.equal(body.result.cacheScope, "public");
  assert.ok(body.result.tools.some((tool) => tool.name === "aureon_rank_usdt_perpetuals"));
});

test("MCP current stateless tools/call validates the mirrored name and method headers", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.AUREON_API_TOKEN,
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": "aureon_check_health"
    },
    body: JSON.stringify({
      jsonrpc: "2.0", id: 11, method: "tools/call",
      params: {
        name: "aureon_check_health", arguments: {},
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "test-client", version: "1.0.0" }
        }
      }
    })
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.isError, false);
  assert.equal(body.result.resultType, "complete");
});

test("MCP current stateless requests reject missing required headers", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.AUREON_API_TOKEN, "mcp-protocol-version": "2026-07-28" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 12, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} } } })
  }), env);
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error.code, -32020);
});


test("public MCP discovery does not require a token", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://claude.ai" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 21, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "public-client", version: "1.0" } } })
  }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
});

test("public MCP tools list excludes private paper account and journal tools", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 22, method: "tools/list" })
  }), env);
  const body = await response.json();
  const names = body.result.tools.map((tool) => tool.name);
  assert.ok(names.includes("aureon_rank_usdt_perpetuals"));
  assert.ok(names.includes("aureon_get_market_batch"));
  assert.equal(names.includes("aureon_get_paper_account"), false);
  assert.equal(names.includes("aureon_log_paper_decision"), false);
});

test("public MCP cannot call private paper journal tool", async () => {
  const response = await worker.fetch(new Request("https://aureon.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 23, method: "tools/call", params: { name: "aureon_log_paper_decision", arguments: { decision: "WAIT", summary: "test" } } })
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.result.isError, true);
});

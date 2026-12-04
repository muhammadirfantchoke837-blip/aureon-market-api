import { getUniverse, getRankedUniverse, getBybitMarketDetail, getBinanceMarketDetail, safeError } from "./exchanges.js";
import { handleMcp } from "./mcp.js";
import { ALLOWED_EXCHANGES, ALLOWED_INTERVALS, envelope, errorEnvelope, isValidSymbol, parseCsv } from "./validation.js";

const MAX_BODY_BYTES = 32_768;
const API_PREFIX = "/v1";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

function allowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || env.ALLOWED_ORIGIN || "").split(",").map((value) => value.trim()).filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins(env).includes(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type,Idempotency-Key,X-API-Key,MCP-Protocol-Version,Mcp-Method,Mcp-Name",
    "access-control-max-age": "600",
    "vary": "Origin"
  };
}

async function authOk(request, env) {
  const expected = env.AUREON_API_TOKEN;
  if (!expected || expected.length < 32) return false;
  const supplied = request.headers.get("authorization") || "";
  const candidate = supplied.startsWith("Bearer ") ? supplied.slice(7) : (request.headers.get("x-api-key") || "");
  const a = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(expected));
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(candidate));
  const aa = new Uint8Array(a);
  const bb = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < aa.length; i += 1) diff |= aa[i] ^ bb[i];
  return diff === 0 && candidate.length > 0;
}

async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  try { return JSON.parse(text); } catch { throw new Error("INVALID_JSON"); }
}

function requireDb(env) {
  if (!env.DB) throw new Error("D1_BINDING_NOT_CONFIGURED");
  return env.DB;
}

async function handle(request, env) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") return new Response(null, { status: 204 });
  if (method === "GET" && url.pathname === "/health") {
    return json({ service: "aureon-market-api", status: "ok", api_version: env.AUREON_API_VERSION || "1.0.0", server_time: new Date().toISOString(), exchanges: ["bybit", "binance"], exchange_access: "public-read-only", paper_execution: "not-enabled-in-foundation", scheduler: "disabled", live_order_routes: false });
  }
  const publicRoutes = new Map([
    ["/public/v1/market/universe", "/v1/market/universe"],
    ["/public/v1/market/rank", "/v1/market/rank"],
    ["/public/v1/market/detail", "/v1/market/detail"],
    ["/public/v1/market/batch-detail", "/v1/market/batch-detail"],
    ["/public/v1/liquidity/heatmap-status", "/v1/liquidity/heatmap"]
  ]);
  if (method === "GET" && publicRoutes.has(url.pathname)) {
    if (!env.AUREON_API_TOKEN || env.AUREON_API_TOKEN.length < 32) return json(errorEnvelope("SERVER_NOT_CONFIGURED", "AUREON API token is not configured."), 503);
    const cacheTtl = url.pathname.endsWith("/rank") || url.pathname.endsWith("/detail") || url.pathname.endsWith("/batch-detail") ? 5 : 30;
    const cacheKey = new Request(url.toString(), { method: "GET" });
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (cache) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }
    const targetPath = publicRoutes.get(url.pathname) + url.search;
    const innerRequest = new Request("https://aureon.internal" + targetPath, { headers: { authorization: "Bearer " + env.AUREON_API_TOKEN } });
    const response = await handle(innerRequest, env);
    const headers = new Headers(response.headers);
    headers.set("access-control-allow-origin", "*");
    headers.set("cache-control", "public, max-age=" + cacheTtl);
    const output = new Response(response.body, { status: response.status, headers });
    if (cache && response.ok) await cache.put(cacheKey, output.clone());
    return output;
  }
  if (url.pathname === "/mcp") {
    const privateAuthorized = await authOk(request, env);
    return handleMcp(request, env, async (path, innerMethod = "GET", payload) => {
      const headers = new Headers();
      if (privateAuthorized) headers.set("authorization", "Bearer " + env.AUREON_API_TOKEN);
      if (payload !== undefined) headers.set("content-type", "application/json");
      const innerRequest = new Request("https://aureon.internal" + path, { method: innerMethod, headers, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
      return handle(innerRequest, env);
    }, { publicOnly: !privateAuthorized });
  }
  if (!url.pathname.startsWith(API_PREFIX + "/")) return json(errorEnvelope("NOT_FOUND", "Route not found."), 404);
  if (!["GET", "POST"].includes(method)) return json(errorEnvelope("METHOD_NOT_ALLOWED", "Method not allowed."), 405, { allow: "GET,POST,OPTIONS" });
  if (!(await authOk(request, env))) return json(errorEnvelope("UNAUTHORIZED", "A valid AUREON application token is required."), 401);
  if (method === "GET" && url.pathname === "/v1/market/rank") {
    const limit = Math.max(1, Math.min(10, Number(url.searchParams.get("limit") || 10)));
    const minimum = Math.max(0, Math.min(1000000000000, Number(url.searchParams.get("min_quote_turnover") || 1000000)));
    if (!Number.isFinite(limit) || !Number.isFinite(minimum)) return json(errorEnvelope("INVALID_QUERY", "Invalid ranking parameters."), 400);
    const result = await getRankedUniverse(env, { limit, minQuoteTurnover: minimum });
    return json(envelope(result.candidates, { sources: result.sources, quality: { ...result.quality, eligible_market_count: result.eligible_market_count, ranking_method: result.ranking_method, warnings: result.quality.warnings } }));
  }
  if (method === "GET" && url.pathname === "/v1/market/universe") {
    const result = await getUniverse(env);
    return json(envelope({ instruments: result.instruments }, { sources: result.sources, quality: result.quality }));
  }
  if (method === "GET" && (url.pathname === "/v1/market/detail" || url.pathname === "/v1/market/batch-detail")) {
    const exchange = url.searchParams.get("exchange");
    const batch = url.pathname.endsWith("batch-detail");
    const symbols = batch ? parseCsv(url.searchParams.get("symbols"), { max: 4, validate: (value) => isValidSymbol(value) && value.endsWith("USDT") }) : [url.searchParams.get("symbol")];
    const symbol = symbols[0];
    if (!ALLOWED_EXCHANGES.has(exchange) || !isValidSymbol(symbol) || !symbol.endsWith("USDT")) return json(errorEnvelope("INVALID_QUERY", "Provide exchange=bybit|binance and a valid USDT symbol."), 400);
    const intervals = parseCsv(url.searchParams.get("intervals"), { fallback: ["5", "15", "60", "240"], max: 4, validate: (x) => ALLOWED_INTERVALS.has(x) });
    if (!symbols.length || symbols.some((value) => !isValidSymbol(value) || !value.endsWith("USDT"))) return json(errorEnvelope("INVALID_QUERY", "Provide one valid USDT symbol or up to four comma-separated USDT symbols."), 400);
    const base = exchange === "bybit" ? (env.BYBIT_BASE_URL || "https://api.bybit.com") : (env.BINANCE_BASE_URL || "https://fapi.binance.com");
    const collect = (value) => exchange === "bybit" ? getBybitMarketDetail(base, value, intervals) : getBinanceMarketDetail(base, value, intervals);
    const results = [];
    for (const value of symbols) {
      try { results.push({ status: "fulfilled", value: await collect(value) }); }
      catch (reason) { results.push({ status: "rejected", reason }); }
    }
    const details = results.map((result, index) => result.status === "fulfilled" ? result.value : ({ exchange, symbol: symbols[index], data: null, quality: { status: "UNAVAILABLE", completeness: 0, warnings: [safeError(result.reason)] }, sources: [] }));
    const sources = details.flatMap((detail) => detail.sources);
    const warnings = details.flatMap((detail) => detail.quality.warnings ?? []);
    const complete = details.every((detail) => detail.quality.status === "OK");
    const some = details.some((detail) => detail.quality.completeness > 0);
    const quality = { status: complete ? "OK" : some ? "DEGRADED" : "UNAVAILABLE", completeness: details.reduce((sum, detail) => sum + detail.quality.completeness, 0) / details.length, warnings };
    return json(envelope(batch ? { details } : details[0], { sources, quality }));
  }
  if (method === "GET" && url.pathname === "/v1/liquidity/heatmap") {
    return json(envelope({ status: "UNAVAILABLE", reason: "CONTINUOUS_ORDERBOOK_COLLECTOR_NOT_CONFIGURED", message: "A current order-book snapshot is not a historical liquidity heatmap. Continuous sampling must be implemented and validated before this endpoint returns a heatmap." }, { quality: { status: "UNAVAILABLE", completeness: 0, missing_fields: ["continuous_orderbook_history"] } }));
  }
  if (method === "GET" && url.pathname === "/v1/paper/account") {
    const db = requireDb(env);
    const account = await db.prepare("SELECT * FROM paper_account WHERE account_id = 'main' LIMIT 1").first();
    if (!account) return json(errorEnvelope("PAPER_ACCOUNT_NOT_INITIALIZED", "Apply the D1 migration to create the single paper account."), 503);
    return json(envelope(account));
  }
  if (method === "GET" && url.pathname === "/v1/paper/positions") {
    const db = requireDb(env);
    const result = await db.prepare("SELECT * FROM paper_positions WHERE status = 'OPEN' ORDER BY opened_at DESC LIMIT 1").all();
    return json(envelope({ positions: result.results ?? [] }));
  }
  if (method === "POST" && url.pathname === "/v1/paper/decisions") {
    const body = await readJson(request);
    if (!body || !["ENTER", "WAIT", "NO_TRADE"].includes(body.decision) || typeof body.summary !== "string" || body.summary.length > 4000) return json(errorEnvelope("INVALID_DECISION", "decision and summary are required; decision must be ENTER, WAIT or NO_TRADE."), 400);
    const db = requireDb(env);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO paper_decisions (decision_id, decision, summary, payload_json, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, body.decision, body.summary, JSON.stringify(body), new Date().toISOString()).run();
    return json(envelope({ decision_id: id, saved: true, note: "Decision journalled only; no paper order or position was created." }), 201);
  }
  if (method === "POST" && (url.pathname === "/v1/paper/orders/simulate" || url.pathname === "/v1/paper/positions/manage")) return json(errorEnvelope("PAPER_ENGINE_NOT_ENABLED", "The realistic paper execution engine is intentionally disabled in this foundation build. Complete its fill-model, margin and liquidation tests before enabling it."), 501);
  return json(errorEnvelope("NOT_FOUND", "Route not found."), 404);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const requestUrl = new URL(request.url);
    const publicGet = request.method === "GET" && requestUrl.pathname.startsWith("/public/v1/");
    const publicMcp = requestUrl.pathname === "/mcp" && !request.headers.get("authorization") && !request.headers.get("x-api-key");
    const originAllowlist = allowedOrigins(env);
    // Public market-data REST/MCP surfaces are read-only. Protected routes reject unknown origins before handling.
    if (origin && !publicGet && !publicMcp && !originAllowlist.includes(origin)) {
      return json(errorEnvelope("ORIGIN_NOT_ALLOWED", "Origin is not allowed."), 403);
    }
    const headers = (publicGet || publicMcp) ? { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "Content-Type,MCP-Protocol-Version,Mcp-Method,Mcp-Name" } : corsHeaders(request, env);
    try {
      const response = await handle(request, env);
      const merged = new Headers(response.headers);
      for (const [key, value] of Object.entries(headers)) merged.set(key, value);
      return new Response(response.body, { status: response.status, headers: merged });
    } catch (error) {
      const message = String(error?.message ?? "internal error");
      const status = message === "BODY_TOO_LARGE" ? 413 : message === "INVALID_JSON" || message === "INVALID_QUERY_PARAMETER" ? 400 : 502;
      const code = message === "BODY_TOO_LARGE" ? "BODY_TOO_LARGE" : message === "INVALID_JSON" ? "INVALID_JSON" : message === "INVALID_QUERY_PARAMETER" ? "INVALID_QUERY_PARAMETER" : "UPSTREAM_OR_INTERNAL_ERROR";
      console.error(JSON.stringify({ event: "request_failed", code, path: new URL(request.url).pathname, error: safeError(error) }));
      const response = json(errorEnvelope(code, status === 502 ? "The request could not be completed. Check service diagnostics." : message), status);
      const merged = new Headers(response.headers);
      for (const [key, value] of Object.entries(headers)) merged.set(key, value);
      return new Response(response.body, { status: response.status, headers: merged });
    }
  }
};

const PROTOCOL_VERSION = "2025-03-26";
const MODERN_PROTOCOL_VERSION = "2026-07-28";
const SERVER_INFO = { name: "aureon-market-analyst", version: "1.0.0" };

const tools = [
  { name: "aureon_check_health", description: "Check AUREON API status and configured exchange coverage. Health does not prove that every upstream exchange feed is available.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "aureon_rank_usdt_perpetuals", description: "Rank up to ten active Bybit/Binance USDT linear perpetual contracts using combined 24h quote turnover, top-of-book spread and venue availability. This is a liquidity shortlist, NOT a trade signal or win-probability score.", inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 10, default: 10 }, min_quote_turnover_usdt: { type: "number", minimum: 0, default: 1000000 } }, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } },
  { name: "aureon_get_market_detail", description: "Fetch and normalize candles (5m/15m/1h/4h), ticker, depth snapshot, recent trades, open interest and funding for one Bybit or Binance USDT perpetual. Depth is a snapshot, not a heatmap; trade delta is only for returned trades.", inputSchema: { type: "object", properties: { exchange: { type: "string", enum: ["bybit","binance"] }, symbol: { type: "string", pattern: "^[A-Z0-9]{3,24}USDT$" }, intervals: { type: "array", items: { type: "string", enum: ["5","15","60","240"] }, maxItems: 4 } }, required: ["exchange","symbol"], additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } },
  { name: "aureon_get_market_batch", description: "Fetch normalized market details for up to four symbols on one exchange. Use repeated calls for multiple batches; stay within the bounded request budget.", inputSchema: { type: "object", properties: { exchange: { type: "string", enum: ["bybit","binance"] }, symbols: { type: "array", minItems: 1, maxItems: 4, items: { type: "string", pattern: "^[A-Z0-9]{3,24}USDT$" } }, intervals: { type: "array", items: { type: "string", enum: ["5","15","60","240"] }, maxItems: 4 } }, required: ["exchange","symbols"], additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } },
  { name: "aureon_heatmap_status", description: "Report whether historical liquidity heatmap collection is available. Never confuse one order-book snapshot with a heatmap.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "aureon_get_paper_account", description: "Read the one 100 USDT AUREON paper account. Requires the separate AUREON D1 database to be deployed and migrated.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "aureon_get_open_paper_positions", description: "Read the single paper portfolio's open position, if any. Does not change or manage positions.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "aureon_log_paper_decision", description: "Append a paper research decision (ENTER/WAIT/NO_TRADE) to the journal. This does NOT create a simulated order, fill or position. The realistic execution engine is still a separately gated feature.", inputSchema: { type: "object", properties: { decision: { type: "string", enum: ["ENTER","WAIT","NO_TRADE"] }, summary: { type: "string", minLength: 1, maxLength: 4000 } }, required: ["decision","summary"], additionalProperties: false }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } }
];

function response(id, result) { return { jsonrpc: "2.0", id, result: { resultType: "complete", ...result } }; }
function rpcError(id, code, message, data = undefined) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message, ...(data === undefined ? {} : { data }) } };
}
function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function textResult(value, isError = false) {
  const serialized = JSON.stringify(value);
  return { resultType: "complete", content: [{ type: "text", text: serialized }], structuredContent: value && typeof value === "object" ? value : { value }, isError };
}

const PUBLIC_TOOL_NAMES = new Set([
  "aureon_check_health",
  "aureon_rank_usdt_perpetuals",
  "aureon_get_market_detail",
  "aureon_get_market_batch",
  "aureon_heatmap_status"
]);

export async function handleMcp(request, env, callApi, { publicOnly = false } = {}) {
  const exposedTools = publicOnly ? tools.filter((tool) => PUBLIC_TOOL_NAMES.has(tool.name)) : tools;
  if (request.method !== "POST") return json({ error: "MCP endpoint accepts POST only." }, 405);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return json({ error: "Content-Type must be application/json." }, 415);
  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 32768) return json({ error: "Request body too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json(rpcError(null, -32700, "Parse error."), 400);
  }
  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") return json(rpcError(body?.id, -32600, "Invalid JSON-RPC request."), 400);
  const id = body.id;
  const headerVersion = request.headers.get("mcp-protocol-version");
  const metaVersion = body.params?._meta?.["io.modelcontextprotocol/protocolVersion"];
  const modern = headerVersion === MODERN_PROTOCOL_VERSION || metaVersion === MODERN_PROTOCOL_VERSION;
  const mismatch = (message) => json(rpcError(id, -32020, "HeaderMismatch: " + message), 400);
  if (modern) {
    if (!headerVersion || !metaVersion || headerVersion !== metaVersion) return mismatch("MCP-Protocol-Version must match request _meta.");
    if (request.headers.get("mcp-method") !== body.method) return mismatch("Mcp-Method must match JSON-RPC method.");
    if (body.method === "tools/call" && request.headers.get("mcp-name") !== body.params?.name) return mismatch("Mcp-Name must match tools/call params.name.");
    if (!body.params?._meta?.["io.modelcontextprotocol/clientCapabilities"] || typeof body.params._meta["io.modelcontextprotocol/clientCapabilities"] !== "object") return mismatch("clientCapabilities must be supplied in request _meta.");
  } else if (headerVersion && metaVersion && headerVersion !== metaVersion) {
    return mismatch("MCP-Protocol-Version does not match request _meta.");
  }
  if (headerVersion && headerVersion !== MODERN_PROTOCOL_VERSION && !["2025-03-26", "2025-06-18", "2025-11-25"].includes(headerVersion)) {
    return json(rpcError(id, -32021, "UnsupportedProtocolVersionError", { supportedVersions: [MODERN_PROTOCOL_VERSION] }), 400);
  }
  if (body.method === "notifications/initialized" || (body.method.startsWith("notifications/") && id === undefined)) return new Response(null, { status: 202 });
  if (body.method === "server/discover") {
    return json(response(id, {
      supportedVersions: [MODERN_PROTOCOL_VERSION],
      capabilities: { tools: { listChanged: false } },
      instructions: "AUREON is a paper-only research desk. Exchange access is public read-only. A paper decision journal entry is not an order or fill.",
      ttlMs: 0,
      cacheScope: "private",
      _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO }
    }));
  }
  if (modern && (body.method === "initialize" || body.method === "ping")) {
    return json(rpcError(id, -32601, "Method not found."), 404);
  }
  if (!modern && body.method === "initialize") {
    const requested = body.params?.protocolVersion ?? PROTOCOL_VERSION;
    const supported = ["2025-03-26", "2025-06-18", "2025-11-25"];
    const protocolVersion = supported.includes(requested) ? requested : PROTOCOL_VERSION;
    return json(response(id, {
      protocolVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: "AUREON is paper-only and uses public read-only Bybit/Binance USDT perpetual market data. It does not place real orders. Check tool results' timestamps and quality. A journal decision is not a paper fill."
    }));
  }
  if (!modern && body.method === "ping") return json(response(id, {}));
  if (body.method === "tools/list") return json(response(id, { tools: exposedTools, ttlMs: 60000, cacheScope: "public", _meta: modern ? { "io.modelcontextprotocol/serverInfo": SERVER_INFO } : undefined }));
  if (body.method !== "tools/call") return json(rpcError(id, -32601, "Method not found."), 404);
  const name = body.params?.name;
  const args = body.params?.arguments ?? {};
  const definition = exposedTools.find((item) => item.name === name);
  if (!definition) return json(response(id, textResult({ error: "Unknown AUREON tool.", tool: name }, true)));
  try {
    let path;
    let method = "GET";
    let payload;
    const intervals = Array.isArray(args.intervals) && args.intervals.length ? args.intervals.join(",") : "5,15,60,240";
    const prefix = publicOnly ? "/public/v1" : "/v1";
    if (name === "aureon_check_health") path = "/health";
    else if (name === "aureon_rank_usdt_perpetuals") path = prefix + "/market/rank?limit=" + encodeURIComponent(args.limit ?? 10) + "&min_quote_turnover=" + encodeURIComponent(args.min_quote_turnover_usdt ?? 1000000);
    else if (name === "aureon_get_market_detail") path = prefix + "/market/detail?exchange=" + encodeURIComponent(args.exchange) + "&symbol=" + encodeURIComponent(args.symbol) + "&intervals=" + encodeURIComponent(intervals);
    else if (name === "aureon_get_market_batch") path = prefix + "/market/batch-detail?exchange=" + encodeURIComponent(args.exchange) + "&symbols=" + encodeURIComponent(args.symbols.join(",")) + "&intervals=" + encodeURIComponent(intervals);
    else if (name === "aureon_heatmap_status") path = publicOnly ? "/public/v1/liquidity/heatmap-status" : "/v1/liquidity/heatmap";
    else if (name === "aureon_get_paper_account") path = "/v1/paper/account";
    else if (name === "aureon_get_open_paper_positions") path = "/v1/paper/positions";
    else if (name === "aureon_log_paper_decision") { path = "/v1/paper/decisions"; method = "POST"; payload = args; }
    else throw new Error("Unsupported tool.");
    const upstream = await callApi(path, method, payload);
    const value = await upstream.json();
    const isError = !upstream.ok;
    return json(response(id, textResult(value, isError)));
  } catch (error) {
    return json(response(id, textResult({ error: "AUREON_TOOL_FAILED", message: String(error?.message ?? "Unknown error").slice(0, 200) }, true)));
  }
}

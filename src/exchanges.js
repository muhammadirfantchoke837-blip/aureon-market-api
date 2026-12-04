import { toIso } from "./validation.js";

const TIMEOUT_MS = 8000;

async function mapLimit(items, concurrency, mapper) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      try { results[index] = { status: "fulfilled", value: await mapper(items[index], index) }; }
      catch (reason) { results[index] = { status: "rejected", reason }; }
    }
  });
  await Promise.all(runners);
  return results;
}

async function getJson(url, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort("upstream_timeout"), TIMEOUT_MS);
  const started = Date.now();
  try {
    const response = await fetchImpl(url, { method: "GET", headers: { "accept": "application/json", "user-agent": "AUREON-Market-Data/0.1" }, signal: controller.signal });
    if (!response.ok) {
      const error = new Error(`UPSTREAM_HTTP_${response.status}`);
      error.status = response.status;
      error.retryable = response.status === 429 || response.status >= 500;
      error.retryAfter = response.headers.get("retry-after");
      throw error;
    }
    return { body: await response.json(), latencyMs: Date.now() - started };
  } finally { clearTimeout(timer); }
}

function url(base, path, params = {}) {
  const target = new URL(path, base);
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== "") target.searchParams.set(key, String(value));
  return target.toString();
}

function bybitResult(body) {
  if (!body || body.retCode !== 0) {
    const error = new Error(`BYBIT_API_ERROR_${body?.retCode ?? "UNKNOWN"}`);
    error.retryable = false;
    throw error;
  }
  return body.result;
}

export async function getBybitUniverse(base, fetchImpl = fetch) {
  const started = Date.now();
  let cursor;
  const instruments = [];
  let pages = 0;
  do {
    const result = await getJson(url(base, "/v5/market/instruments-info", { category: "linear", limit: 1000, cursor }), fetchImpl);
    const page = bybitResult(result.body);
    instruments.push(...(page.list ?? []));
    cursor = page.nextPageCursor || undefined;
    pages += 1;
  } while (cursor && pages < 5);
  const filtered = instruments.filter((x) => x.status === "Trading" && x.quoteCoin === "USDT" && x.settleCoin === "USDT" && x.contractType === "LinearPerpetual");
  return {
    exchange: "bybit", received_at: new Date().toISOString(), latency_ms: Date.now() - started, pages, incomplete_pagination: Boolean(cursor),
    instruments: filtered.map((x) => ({ symbol: x.symbol, base_asset: x.baseCoin, quote_asset: x.quoteCoin, settle_asset: x.settleCoin, status: x.status, contract_type: x.contractType, price_tick: x.priceFilter?.tickSize ?? null, quantity_step: x.lotSizeFilter?.qtyStep ?? null, min_quantity: x.lotSizeFilter?.minOrderQty ?? null, min_notional: x.lotSizeFilter?.minNotionalValue ?? null, max_leverage: x.leverageFilter?.maxLeverage ?? null, funding_interval_minutes: x.fundingInterval ?? null, raw_onboard_at: x.launchTime ?? null }))
  };
}

export async function getBinanceUniverse(base, fetchImpl = fetch) {
  const result = await getJson(url(base, "/fapi/v1/exchangeInfo"), fetchImpl);
  const filtered = (result.body.symbols ?? []).filter((x) => x.status === "TRADING" && x.quoteAsset === "USDT" && x.marginAsset === "USDT" && x.contractType === "PERPETUAL");
  return {
    exchange: "binance", received_at: new Date().toISOString(), latency_ms: result.latencyMs,
    instruments: filtered.map((x) => {
      const filter = (type) => x.filters?.find((f) => f.filterType === type);
      const price = filter("PRICE_FILTER"); const lot = filter("LOT_SIZE"); const notional = filter("MIN_NOTIONAL") ?? filter("NOTIONAL");
      return { symbol: x.symbol, base_asset: x.baseAsset, quote_asset: x.quoteAsset, settle_asset: x.marginAsset, status: x.status, contract_type: x.contractType, price_tick: price?.tickSize ?? null, quantity_step: lot?.stepSize ?? null, min_quantity: lot?.minQty ?? null, min_notional: notional?.notional ?? notional?.minNotional ?? null, max_leverage: null, funding_interval_minutes: null, raw_onboard_at: x.onboardDate ?? null };
    })
  };
}

export async function getUniverse(env, fetchImpl = fetch) {
  const results = await Promise.allSettled([getBybitUniverse(env.BYBIT_BASE_URL || "https://api.bybit.com", fetchImpl), getBinanceUniverse(env.BINANCE_BASE_URL || "https://fapi.binance.com", fetchImpl)]);
  const venues = {}; const sources = []; const warnings = [];
  if (results[0].status === "fulfilled") {
    venues.bybit = results[0].value.instruments;
    sources.push({ exchange: "bybit", endpoint: "/v5/market/instruments-info", received_at: results[0].value.received_at, latency_ms: results[0].value.latency_ms, status: "OK" });
    if (results[0].value.incomplete_pagination) warnings.push("Bybit universe pagination reached the configured page cap.");
  } else warnings.push(`Bybit universe unavailable: ${safeError(results[0].reason)}`);
  if (results[1].status === "fulfilled") {
    venues.binance = results[1].value.instruments;
    sources.push({ exchange: "binance", endpoint: "/fapi/v1/exchangeInfo", received_at: results[1].value.received_at, latency_ms: results[1].value.latency_ms, status: "OK" });
  } else warnings.push(`Binance universe unavailable: ${safeError(results[1].reason)}`);
  const bybit = new Map((venues.bybit ?? []).map((x) => [x.symbol, x])); const binance = new Map((venues.binance ?? []).map((x) => [x.symbol, x]));
  const symbols = [...new Set([...bybit.keys(), ...binance.keys()])].sort();
  const instruments = symbols.map((symbol) => ({ canonical_symbol: symbol, base_asset: (bybit.get(symbol) ?? binance.get(symbol)).base_asset, quote_asset: "USDT", settle_asset: "USDT", market_type: "linear_perpetual", venues: { ...(bybit.has(symbol) ? { bybit: bybit.get(symbol) } : {}), ...(binance.has(symbol) ? { binance: binance.get(symbol) } : {}) } }));
  const status = sources.length === 2 ? "OK" : sources.length === 1 ? "DEGRADED" : "UNAVAILABLE";
  return { instruments, sources, quality: { status, completeness: sources.length / 2, warnings } };
}

export async function getBybitMarketDetail(base, symbol, intervals, fetchImpl = fetch) {
  const started = Date.now();
  const requests = [["ticker", url(base, "/v5/market/tickers", { category: "linear", symbol })], ["orderbook", url(base, "/v5/market/orderbook", { category: "linear", symbol, limit: 50 })], ["trades", url(base, "/v5/market/recent-trade", { category: "linear", symbol, limit: 200 })], ["open_interest", url(base, "/v5/market/open-interest", { category: "linear", symbol, intervalTime: "5min", limit: 2 })], ["funding_history", url(base, "/v5/market/funding/history", { category: "linear", symbol, limit: 2 })], ...intervals.map((interval) => [`kline_${interval}`, url(base, "/v5/market/kline", { category: "linear", symbol, interval, limit: 200 })])];
  const results = await mapLimit(requests, 4, async ([key, endpoint]) => { const result = await getJson(endpoint, fetchImpl); return { key, result: bybitResult(result.body), latency_ms: result.latencyMs, endpoint: new URL(endpoint).pathname }; });
  const data = {}; const sources = []; const warnings = [];
  for (let i = 0; i < requests.length; i += 1) {
    const outcome = results[i]; const [key] = requests[i];
    if (outcome.status === "fulfilled") { data[key] = outcome.value.result; sources.push({ exchange: "bybit", endpoint: outcome.value.endpoint, latency_ms: outcome.value.latency_ms, status: "OK" }); }
    else { data[key] = null; warnings.push(`${key}: ${safeError(outcome.reason)}`); }
  }
  return { exchange: "bybit", symbol, data, received_at: new Date().toISOString(), latency_ms: Date.now() - started, sources, quality: { status: sources.length === requests.length ? "OK" : sources.length > 0 ? "DEGRADED" : "UNAVAILABLE", completeness: sources.length / requests.length, warnings } };
}

export async function getBinanceMarketDetail(base, symbol, intervals, fetchImpl = fetch) {
  const started = Date.now(); const binanceIntervals = { "5": "5m", "15": "15m", "60": "1h", "240": "4h" };
  const requests = [["ticker", url(base, "/fapi/v1/ticker/24hr", { symbol })], ["book_ticker", url(base, "/fapi/v1/ticker/bookTicker", { symbol })], ["orderbook", url(base, "/fapi/v1/depth", { symbol, limit: 50 })], ["trades", url(base, "/fapi/v1/aggTrades", { symbol, limit: 200 })], ["open_interest", url(base, "/fapi/v1/openInterest", { symbol })], ["premium_index", url(base, "/fapi/v1/premiumIndex", { symbol })], ["funding_history", url(base, "/fapi/v1/fundingRate", { symbol, limit: 2 })], ...intervals.map((interval) => [`kline_${interval}`, url(base, "/fapi/v1/klines", { symbol, interval: binanceIntervals[interval], limit: 200 })])];
  const results = await mapLimit(requests, 4, async ([key, endpoint]) => { const result = await getJson(endpoint, fetchImpl); return { key, body: result.body, latency_ms: result.latencyMs, endpoint: new URL(endpoint).pathname }; });
  const data = {}; const sources = []; const warnings = [];
  for (let i = 0; i < requests.length; i += 1) {
    const outcome = results[i]; const [key] = requests[i];
    if (outcome.status === "fulfilled") { data[key] = outcome.value.body; sources.push({ exchange: "binance", endpoint: outcome.value.endpoint, latency_ms: outcome.value.latency_ms, status: "OK" }); }
    else { data[key] = null; warnings.push(`${key}: ${safeError(outcome.reason)}`); }
  }
  return { exchange: "binance", symbol, data, received_at: new Date().toISOString(), latency_ms: Date.now() - started, sources, quality: { status: sources.length === requests.length ? "OK" : sources.length > 0 ? "DEGRADED" : "UNAVAILABLE", completeness: sources.length / requests.length, warnings } };
}

export function safeError(error) { const message = String(error?.message ?? "upstream error"); return message.replace(/https?:\/\/\S+/gi, "[upstream-url]").slice(0, 160); }
export function upstreamStatus(error) { if (error?.status === 429) return 503; if (error?.status >= 500) return 502; return 502; }
export function timestampToIso(ms) { return toIso(ms); }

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
  return { exchange: "bybit", symbol, data, normalized: normalizeBybitDetail(data, symbol, intervals), received_at: new Date().toISOString(), latency_ms: Date.now() - started, sources, quality: { status: sources.length === requests.length ? "OK" : sources.length > 0 ? "DEGRADED" : "UNAVAILABLE", completeness: sources.length / requests.length, warnings } };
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
  return { exchange: "binance", symbol, data, normalized: normalizeBinanceDetail(data, symbol, intervals), received_at: new Date().toISOString(), latency_ms: Date.now() - started, sources, quality: { status: sources.length === requests.length ? "OK" : sources.length > 0 ? "DEGRADED" : "UNAVAILABLE", completeness: sources.length / requests.length, warnings } };
}

export function safeError(error) { const message = String(error?.message ?? "upstream error"); return message.replace(/https?:\/\/\S+/gi, "[upstream-url]").slice(0, 160); }
export function upstreamStatus(error) { if (error?.status === 429) return 503; if (error?.status >= 500) return 502; return 502; }
export function timestampToIso(ms) { return toIso(ms); }


function firstValue(value) {
  if (Array.isArray(value)) return value[0] ?? null;
  if (value && Array.isArray(value.list)) return value.list[0] ?? null;
  return value ?? null;
}

function asNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeLevels(levels) {
  return (levels ?? []).map((level) => ({
    price: String(level[0] ?? ""),
    quantity: String(level[1] ?? ""),
    notional: String((asNumber(level[0]) ?? 0) * (asNumber(level[1]) ?? 0))
  }));
}

function normalizeCandles(raw, exchange, interval) {
  const rows = Array.isArray(raw) ? raw : Array.isArray(raw?.list) ? raw.list : [];
  const duration = Number(interval) * 60_000;
  const now = Date.now();
  const candles = rows.map((row) => {
    if (exchange === "bybit") {
      const open = Number(row[0]);
      const closeTime = open + duration - 1;
      return {
        open_time: new Date(open).toISOString(),
        close_time: new Date(closeTime).toISOString(),
        open: String(row[1]), high: String(row[2]), low: String(row[3]), close: String(row[4]),
        base_volume: String(row[5]), quote_volume: String(row[6] ?? ""),
        closed: closeTime < now
      };
    }
    const open = Number(row[0]);
    const closeTime = Number(row[6] ?? (open + duration - 1));
    return {
      open_time: new Date(open).toISOString(),
      close_time: new Date(closeTime).toISOString(),
      open: String(row[1]), high: String(row[2]), low: String(row[3]), close: String(row[4]),
      base_volume: String(row[5]), quote_volume: String(row[7] ?? ""),
      closed: closeTime < now
    };
  });
  return candles.sort((a, b) => Date.parse(a.open_time) - Date.parse(b.open_time));
}

function summarizeTrades(raw, exchange) {
  const rows = Array.isArray(raw) ? raw : Array.isArray(raw?.list) ? raw.list : [];
  const trades = rows.map((row) => {
    if (exchange === "bybit") {
      const side = String(row.side ?? "").toLowerCase() === "buy" ? "BUY" : "SELL";
      return { id: String(row.execId ?? row.tradeId ?? ""), price: String(row.price ?? ""), quantity: String(row.size ?? row.qty ?? ""), aggressor_side: side, timestamp: toIso(row.time ?? row.execTime), block_trade: Boolean(row.isBlockTrade) };
    }
    const buyerMaker = Boolean(row.m);
    return { id: String(row.a ?? row.id ?? ""), price: String(row.p ?? ""), quantity: String(row.q ?? ""), aggressor_side: buyerMaker ? "SELL" : "BUY", timestamp: toIso(row.T ?? row.time), block_trade: false };
  }).filter((trade) => trade.price && trade.quantity);
  const buyQuantity = trades.filter((x) => x.aggressor_side === "BUY").reduce((sum, x) => sum + (asNumber(x.quantity) ?? 0), 0);
  const sellQuantity = trades.filter((x) => x.aggressor_side === "SELL").reduce((sum, x) => sum + (asNumber(x.quantity) ?? 0), 0);
  return {
    trades,
    window_summary: {
      trade_count: trades.length,
      aggressive_buy_quantity: String(buyQuantity),
      aggressive_sell_quantity: String(sellQuantity),
      net_taker_delta_quantity: String(buyQuantity - sellQuantity),
      note: "Window delta is calculated from the returned public trades only; it is not cumulative historical CVD."
    }
  };
}

function normalizeDepth(raw, exchange) {
  const bidsRaw = exchange === "bybit" ? (raw?.b ?? raw?.bids ?? []) : (raw?.bids ?? []);
  const asksRaw = exchange === "bybit" ? (raw?.a ?? raw?.asks ?? []) : (raw?.asks ?? []);
  const bids = normalizeLevels(bidsRaw);
  const asks = normalizeLevels(asksRaw);
  const bidNotional = bids.reduce((sum, x) => sum + (asNumber(x.notional) ?? 0), 0);
  const askNotional = asks.reduce((sum, x) => sum + (asNumber(x.notional) ?? 0), 0);
  const bestBid = bids[0] ?? null;
  const bestAsk = asks[0] ?? null;
  const bidPrice = asNumber(bestBid?.price);
  const askPrice = asNumber(bestAsk?.price);
  const mid = bidPrice !== null && askPrice !== null ? (bidPrice + askPrice) / 2 : null;
  return {
    bids, asks,
    best_bid: bestBid?.price ?? null,
    best_ask: bestAsk?.price ?? null,
    spread_bps: mid && bidPrice !== null && askPrice !== null ? ((askPrice - bidPrice) / mid) * 10_000 : null,
    bid_depth_notional: String(bidNotional),
    ask_depth_notional: String(askNotional),
    depth_imbalance: bidNotional + askNotional > 0 ? (bidNotional - askNotional) / (bidNotional + askNotional) : null,
    note: "Current depth snapshot only; not historical heatmap or evidence of executed volume."
  };
}

function normalizeBybitDetail(data, symbol, intervals) {
  const ticker = firstValue(data.ticker);
  const depth = normalizeDepth(data.orderbook, "bybit");
  const tape = summarizeTrades(data.trades, "bybit");
  const openInterest = firstValue(data.open_interest);
  const funding = firstValue(data.funding_history);
  const candles = {};
  for (const interval of intervals) candles[interval] = normalizeCandles(data["kline_" + interval], "bybit", interval);
  return {
    exchange: "bybit", symbol,
    ticker: ticker ? {
      last_price: ticker.lastPrice ?? null, mark_price: ticker.markPrice ?? null, index_price: ticker.indexPrice ?? null,
      bid_price: ticker.bid1Price ?? depth.best_bid, ask_price: ticker.ask1Price ?? depth.best_ask,
      quote_volume_24h: ticker.turnover24h ?? null, base_volume_24h: ticker.volume24h ?? null,
      price_change_pct_24h: ticker.price24hPcnt ?? null, funding_rate: ticker.fundingRate ?? null,
      next_funding_time: toIso(ticker.nextFundingTime), open_interest_value: ticker.openInterestValue ?? null
    } : null,
    orderbook: depth,
    tape,
    open_interest: openInterest ? { value: openInterest.openInterest ?? null, timestamp: toIso(openInterest.timestamp) } : null,
    funding: funding ? { rate: funding.fundingRate ?? null, funding_time: toIso(funding.fundingRateTimestamp ?? funding.fundingTime) } : null,
    candles
  };
}

function normalizeBinanceDetail(data, symbol, intervals) {
  const ticker = data.ticker ?? null;
  const bookTicker = data.book_ticker ?? null;
  const premium = data.premium_index ?? null;
  const depth = normalizeDepth(data.orderbook, "binance");
  const tape = summarizeTrades(data.trades, "binance");
  const funding = firstValue(data.funding_history);
  const candles = {};
  for (const interval of intervals) candles[interval] = normalizeCandles(data["kline_" + interval], "binance", interval);
  return {
    exchange: "binance", symbol,
    ticker: ticker ? {
      last_price: ticker.lastPrice ?? null, mark_price: premium?.markPrice ?? null, index_price: premium?.indexPrice ?? null,
      bid_price: bookTicker?.bidPrice ?? depth.best_bid, ask_price: bookTicker?.askPrice ?? depth.best_ask,
      quote_volume_24h: ticker.quoteVolume ?? null, base_volume_24h: ticker.volume ?? null,
      price_change_pct_24h: ticker.priceChangePercent ?? null, funding_rate: premium?.lastFundingRate ?? funding?.fundingRate ?? null,
      next_funding_time: toIso(premium?.nextFundingTime), open_interest_value: data.open_interest?.openInterest ?? null
    } : null,
    orderbook: depth,
    tape,
    open_interest: data.open_interest ? { value: data.open_interest.openInterest ?? null, timestamp: new Date().toISOString() } : null,
    funding: funding ? { rate: funding.fundingRate ?? null, funding_time: toIso(funding.fundingTime) } : null,
    candles
  };
}

function spreadBps(bid, ask) {
  const b = asNumber(bid), a = asNumber(ask);
  if (b === null || a === null || b <= 0 || a <= 0 || a < b) return null;
  const mid = (a + b) / 2;
  return mid > 0 ? ((a - b) / mid) * 10_000 : null;
}

export async function getRankedUniverse(env, { limit = 10, minQuoteTurnover = 1_000_000 } = {}, fetchImpl = fetch) {
  const baseBybit = env.BYBIT_BASE_URL || "https://api.bybit.com";
  const baseBinance = env.BINANCE_BASE_URL || "https://fapi.binance.com";
  const universePromise = getUniverse(env, fetchImpl);
  const bybitTickerPromise = getJson(url(baseBybit, "/v5/market/tickers", { category: "linear" }), fetchImpl).then((x) => bybitResult(x.body));
  const binanceTickerPromise = getJson(url(baseBinance, "/fapi/v1/ticker/24hr"), fetchImpl).then((x) => x.body);
  const binanceBookPromise = getJson(url(baseBinance, "/fapi/v1/ticker/bookTicker"), fetchImpl).then((x) => x.body);
  const [universeResult, bybitResultSet, binanceResultSet, binanceBookSet] = await Promise.allSettled([universePromise, bybitTickerPromise, binanceTickerPromise, binanceBookPromise]);
  const warnings = [];
  const universe = universeResult.status === "fulfilled" ? universeResult.value : null;
  if (!universe) warnings.push("Instrument universe unavailable: " + safeError(universeResult.reason));
  const bybitTickers = bybitResultSet.status === "fulfilled" ? (bybitResultSet.value?.list ?? []) : [];
  if (bybitResultSet.status !== "fulfilled") warnings.push("Bybit ticker feed unavailable: " + safeError(bybitResultSet.reason));
  const binanceTickers = binanceResultSet.status === "fulfilled" ? (Array.isArray(binanceResultSet.value) ? binanceResultSet.value : []) : [];
  if (binanceResultSet.status !== "fulfilled") warnings.push("Binance ticker feed unavailable: " + safeError(binanceResultSet.reason));
  const binanceBooks = binanceBookSet.status === "fulfilled" ? (Array.isArray(binanceBookSet.value) ? binanceBookSet.value : []) : [];
  if (binanceBookSet.status !== "fulfilled") warnings.push("Binance book ticker feed unavailable: " + safeError(binanceBookSet.reason));
  const bybitMeta = new Map((universe?.instruments ?? []).map((x) => [x.canonical_symbol, x.venues?.bybit]).filter(([,v]) => v));
  const binanceMeta = new Map((universe?.instruments ?? []).map((x) => [x.canonical_symbol, x.venues?.binance]).filter(([,v]) => v));
  const bybitTickerMap = new Map(bybitTickers.map((x) => [x.symbol, x]));
  const binanceTickerMap = new Map(binanceTickers.map((x) => [x.symbol, x]));
  const binanceBookMap = new Map(binanceBooks.map((x) => [x.symbol, x]));
  const candidates = [];
  for (const symbol of new Set([...bybitMeta.keys(), ...binanceMeta.keys()])) {
    const bm = bybitMeta.get(symbol), nm = binanceMeta.get(symbol);
    const bt = bybitTickerMap.get(symbol), nt = binanceTickerMap.get(symbol), nb = binanceBookMap.get(symbol);
    const bybitTurnover = asNumber(bt?.turnover24h) ?? 0;
    const binanceTurnover = asNumber(nt?.quoteVolume) ?? 0;
    const totalTurnover = bybitTurnover + binanceTurnover;
    if (totalTurnover < minQuoteTurnover) continue;
    const bybitSpread = spreadBps(bt?.bid1Price, bt?.ask1Price);
    const binanceSpread = spreadBps(nb?.bidPrice, nb?.askPrice);
    const spreads = [bybitSpread, binanceSpread].filter((x) => x !== null);
    const bestSpread = spreads.length ? Math.min(...spreads) : null;
    const turnoverScore = Math.min(7, Math.log10(Math.max(totalTurnover, 1)) * 0.75);
    const spreadScore = bestSpread === null ? 0 : bestSpread <= 2 ? 2.5 : bestSpread <= 5 ? 2 : bestSpread <= 10 ? 1 : 0.25;
    const venueScore = bm && nm ? 0.5 : 0;
    const rankScore = Math.max(0, Math.min(10, turnoverScore + spreadScore + venueScore));
    candidates.push({
      symbol, market_type: "linear_perpetual", quote_asset: "USDT", settlement_asset: "USDT",
      venues: {
        ...(bm ? { bybit: { quote_turnover_24h: String(bybitTurnover), last_price: bt?.lastPrice ?? null, spread_bps: bybitSpread, contract: bm } } : {}),
        ...(nm ? { binance: { quote_turnover_24h: String(binanceTurnover), last_price: nt?.lastPrice ?? null, spread_bps: binanceSpread, contract: nm } } : {})
      },
      quote_turnover_24h_combined: String(totalTurnover),
      best_observed_spread_bps: bestSpread,
      liquidity_rank_score: Number(rankScore.toFixed(2)),
      score_meaning: "Liquidity shortlist score only; not the AUREON trade-quality score and not a win probability."
    });
  }
  candidates.sort((a,b) => b.liquidity_rank_score - a.liquidity_rank_score || Number(b.quote_turnover_24h_combined) - Number(a.quote_turnover_24h_combined));
  const ranked = candidates.slice(0, Math.max(1, Math.min(10, limit))).map((x, index) => ({ rank: index + 1, ...x }));
  const sourceCount = (universe?.sources?.length ?? 0) + (bybitResultSet.status === "fulfilled" ? 1 : 0) + (binanceResultSet.status === "fulfilled" ? 1 : 0) + (binanceBookSet.status === "fulfilled" ? 1 : 0);
  return {
    candidates: ranked,
    eligible_market_count: candidates.length,
    ranking_method: "Combined 24h USDT quote turnover, best observed top-of-book spread, and dual-venue availability. This is a liquidity shortlist, not a signal ranking.",
    generated_at: new Date().toISOString(),
    sources: [
      ...(universe?.sources ?? []),
      ...(bybitTickerPromise && bybitResultSet.status === "fulfilled" ? [{ exchange: "bybit", endpoint: "/v5/market/tickers", status: "OK" }] : []),
      ...(binanceResultSet.status === "fulfilled" ? [{ exchange: "binance", endpoint: "/fapi/v1/ticker/24hr", status: "OK" }] : []),
      ...(binanceBookSet.status === "fulfilled" ? [{ exchange: "binance", endpoint: "/fapi/v1/ticker/bookTicker", status: "OK" }] : [])
    ],
    quality: { status: sourceCount === 5 ? "OK" : sourceCount > 0 ? "DEGRADED" : "UNAVAILABLE", completeness: Math.min(1, sourceCount / 5), warnings }
  };
}

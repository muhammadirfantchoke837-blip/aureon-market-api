import test from "node:test";
import assert from "node:assert/strict";
import { getBybitUniverse, getBinanceUniverse, getBinanceMarketDetail } from "../src/exchanges.js";

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

test("Bybit universe keeps active USDT linear perpetuals only", async () => {
  const fetchImpl = async (input) => {
    const u = new URL(input);
    assert.equal(u.pathname, "/v5/market/instruments-info");
    return jsonResponse({ retCode: 0, result: { list: [
      { symbol: "BTCUSDT", baseCoin: "BTC", quoteCoin: "USDT", settleCoin: "USDT", status: "Trading", contractType: "LinearPerpetual", priceFilter: { tickSize: "0.1" }, lotSizeFilter: { qtyStep: "0.001", minOrderQty: "0.001" } },
      { symbol: "BTCUSDC", baseCoin: "BTC", quoteCoin: "USDC", settleCoin: "USDC", status: "Trading", contractType: "LinearPerpetual" },
      { symbol: "OLDUSDT", baseCoin: "OLD", quoteCoin: "USDT", settleCoin: "USDT", status: "PreLaunch", contractType: "LinearPerpetual" }
    ], nextPageCursor: "" } });
  };
  const result = await getBybitUniverse("https://api.bybit.test", fetchImpl);
  assert.equal(result.instruments.length, 1);
  assert.equal(result.instruments[0].symbol, "BTCUSDT");
  assert.equal(result.instruments[0].price_tick, "0.1");
});

test("Binance universe filters to active USDT perpetuals and extracts filters", async () => {
  const fetchImpl = async (input) => {
    const u = new URL(input);
    assert.equal(u.pathname, "/fapi/v1/exchangeInfo");
    return jsonResponse({ symbols: [
      { symbol: "ETHUSDT", baseAsset: "ETH", quoteAsset: "USDT", marginAsset: "USDT", status: "TRADING", contractType: "PERPETUAL", filters: [
        { filterType: "PRICE_FILTER", tickSize: "0.01" },
        { filterType: "LOT_SIZE", stepSize: "0.01", minQty: "0.01" },
        { filterType: "MIN_NOTIONAL", notional: "5" }
      ] },
      { symbol: "ETHUSDC", baseAsset: "ETH", quoteAsset: "USDC", marginAsset: "USDC", status: "TRADING", contractType: "PERPETUAL", filters: [] }
    ] });
  };
  const result = await getBinanceUniverse("https://fapi.binance.test", fetchImpl);
  assert.equal(result.instruments.length, 1);
  assert.equal(result.instruments[0].symbol, "ETHUSDT");
  assert.equal(result.instruments[0].price_tick, "0.01");
  assert.equal(result.instruments[0].min_notional, "5");
});

test("Binance candle intervals map to exchange-native values", async () => {
  const requested = [];
  const fetchImpl = async (input) => {
    const u = new URL(input);
    requested.push([u.pathname, u.searchParams.get("interval")]);
    if (u.pathname === "/fapi/v1/ticker/24hr") return jsonResponse({ symbol: "BTCUSDT" });
    if (u.pathname === "/fapi/v1/ticker/bookTicker") return jsonResponse({ symbol: "BTCUSDT" });
    if (u.pathname === "/fapi/v1/depth") return jsonResponse({ bids: [], asks: [] });
    if (u.pathname === "/fapi/v1/aggTrades") return jsonResponse([]);
    if (u.pathname === "/fapi/v1/openInterest") return jsonResponse({ openInterest: "1" });
    if (u.pathname === "/fapi/v1/premiumIndex") return jsonResponse({ lastFundingRate: "0" });
    if (u.pathname === "/fapi/v1/fundingRate") return jsonResponse([]);
    if (u.pathname === "/fapi/v1/klines") return jsonResponse([]);
    throw new Error("unexpected endpoint");
  };
  const result = await getBinanceMarketDetail("https://fapi.binance.test", "BTCUSDT", ["5", "15", "60", "240"], fetchImpl);
  const intervals = requested.filter(([path]) => path === "/fapi/v1/klines").map(([, interval]) => interval);
  assert.deepEqual(intervals.sort(), ["15m", "1h", "4h", "5m"].sort());
  assert.equal(result.quality.status, "OK");
});

test("Binance detail adapter never exceeds four simultaneous upstream requests", async () => {
  let active = 0;
  let maximum = 0;
  const fetchImpl = async (input) => {
    const u = new URL(input);
    active += 1;
    maximum = Math.max(maximum, active);
    await new Promise((resolve) => setTimeout(resolve, 2));
    active -= 1;
    if (u.pathname === "/fapi/v1/ticker/24hr") return jsonResponse({ symbol: "BTCUSDT" });
    if (u.pathname === "/fapi/v1/ticker/bookTicker") return jsonResponse({ symbol: "BTCUSDT" });
    if (u.pathname === "/fapi/v1/depth") return jsonResponse({ bids: [], asks: [] });
    if (u.pathname === "/fapi/v1/aggTrades") return jsonResponse([]);
    if (u.pathname === "/fapi/v1/openInterest") return jsonResponse({ openInterest: "1" });
    if (u.pathname === "/fapi/v1/premiumIndex") return jsonResponse({ lastFundingRate: "0" });
    if (u.pathname === "/fapi/v1/fundingRate") return jsonResponse([]);
    if (u.pathname === "/fapi/v1/klines") return jsonResponse([]);
    throw new Error("unexpected endpoint");
  };
  await getBinanceMarketDetail("https://fapi.binance.test", "BTCUSDT", ["5", "15", "60", "240"], fetchImpl);
  assert.ok(maximum <= 4, `maximum concurrency was ${maximum}`);
});

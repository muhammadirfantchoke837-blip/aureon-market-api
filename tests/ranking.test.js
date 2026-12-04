import test from "node:test";
import assert from "node:assert/strict";
import { getRankedUniverse } from "../src/exchanges.js";

const response = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

test("top-ten market ranking combines Bybit and Binance USDT quote turnover", async () => {
  const fetchImpl = async (input) => {
    const url = new URL(input);
    if (url.pathname === "/v5/market/instruments-info") return response({ retCode: 0, result: { list: [
      { symbol: "BTCUSDT", baseCoin: "BTC", quoteCoin: "USDT", settleCoin: "USDT", status: "Trading", contractType: "LinearPerpetual", priceFilter: { tickSize: "0.1" }, lotSizeFilter: { qtyStep: "0.001", minOrderQty: "0.001" } }
    ], nextPageCursor: "" } });
    if (url.pathname === "/fapi/v1/exchangeInfo") return response({ symbols: [
      { symbol: "BTCUSDT", baseAsset: "BTC", quoteAsset: "USDT", marginAsset: "USDT", status: "TRADING", contractType: "PERPETUAL", filters: [] }
    ] });
    if (url.pathname === "/v5/market/tickers") return response({ retCode: 0, result: { list: [
      { symbol: "BTCUSDT", lastPrice: "100", turnover24h: "5000000", bid1Price: "99.9", ask1Price: "100.1" }
    ] } });
    if (url.pathname === "/fapi/v1/ticker/24hr") return response([
      { symbol: "BTCUSDT", lastPrice: "100", quoteVolume: "6000000", volume: "60000", priceChangePercent: "1.5" }
    ]);
    if (url.pathname === "/fapi/v1/ticker/bookTicker") return response([
      { symbol: "BTCUSDT", bidPrice: "99.8", askPrice: "100.2" }
    ]);
    throw new Error("Unexpected upstream endpoint: " + url.pathname);
  };
  const result = await getRankedUniverse({
    BYBIT_BASE_URL: "https://api.bybit.test",
    BINANCE_BASE_URL: "https://fapi.binance.test"
  }, { limit: 10, minQuoteTurnover: 1000000 }, fetchImpl);
  assert.equal(result.quality.status, "OK", JSON.stringify(result.quality));
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].symbol, "BTCUSDT");
  assert.equal(result.candidates[0].venues.bybit.quote_turnover_24h, "5000000");
  assert.equal(result.candidates[0].venues.binance.quote_turnover_24h, "6000000");
  assert.equal(result.candidates[0].quote_turnover_24h_combined, "11000000");
  assert.ok(result.candidates[0].liquidity_rank_score > 0);
  assert.match(result.ranking_method, /not a signal/i);
});

test("market ranking excludes contracts below the quote-turnover threshold", async () => {
  const fetchImpl = async (input) => {
    const url = new URL(input);
    if (url.pathname === "/v5/market/instruments-info") return response({ retCode: 0, result: { list: [
      { symbol: "BTCUSDT", baseCoin: "BTC", quoteCoin: "USDT", settleCoin: "USDT", status: "Trading", contractType: "LinearPerpetual" }
    ], nextPageCursor: "" } });
    if (url.pathname === "/fapi/v1/exchangeInfo") return response({ symbols: [] });
    if (url.pathname === "/v5/market/tickers") return response({ retCode: 0, result: { list: [
      { symbol: "BTCUSDT", turnover24h: "1000", bid1Price: "99", ask1Price: "101" }
    ] } });
    if (url.pathname === "/fapi/v1/ticker/24hr") return response([]);
    if (url.pathname === "/fapi/v1/ticker/bookTicker") return response([]);
    throw new Error("Unexpected endpoint: " + url.pathname);
  };
  const result = await getRankedUniverse({
    BYBIT_BASE_URL: "https://api.bybit.test",
    BINANCE_BASE_URL: "https://fapi.binance.test"
  }, { minQuoteTurnover: 1000000 }, fetchImpl);
  assert.equal(result.candidates.length, 0);
  assert.equal(result.eligible_market_count, 0);
});

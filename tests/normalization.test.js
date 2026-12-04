import test from "node:test";
import assert from "node:assert/strict";
import { getBybitMarketDetail } from "../src/exchanges.js";

const response = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

test("Bybit details expose a common normalized representation", async () => {
  const now = Date.now();
  const fetchImpl = async (input) => {
    const url = new URL(input);
    const path = url.pathname;
    let result;
    if (path === "/v5/market/tickers") result = { list: [{
      symbol: "BTCUSDT", lastPrice: "100", markPrice: "100.1", indexPrice: "100.0",
      bid1Price: "99.9", ask1Price: "100.1", turnover24h: "1000000", volume24h: "10000",
      price24hPcnt: "0.01", fundingRate: "0.0001", nextFundingTime: String(now + 3600000)
    }] };
    else if (path === "/v5/market/orderbook") result = { b: [["99.9", "2"]], a: [["100.1", "1"]], ts: String(now) };
    else if (path === "/v5/market/recent-trade") result = { list: [
      { execId: "t1", price: "100", size: "2", side: "Buy", time: String(now) },
      { execId: "t2", price: "99.9", size: "1", side: "Sell", time: String(now) }
    ] };
    else if (path === "/v5/market/open-interest") result = { list: [{ openInterest: "500", timestamp: String(now) }] };
    else if (path === "/v5/market/funding/history") result = { list: [{ fundingRate: "0.0001", fundingRateTimestamp: String(now) }] };
    else if (path === "/v5/market/kline") result = { list: [[String(now - 3600000), "99", "101", "98", "100", "1000", "100000"]] };
    else throw new Error("Unexpected path: " + path);
    return response({ retCode: 0, result });
  };
  const detail = await getBybitMarketDetail("https://api.bybit.test", "BTCUSDT", ["5","15","60","240"], fetchImpl);
  assert.equal(detail.normalized.ticker.last_price, "100");
  assert.equal(detail.normalized.orderbook.best_bid, "99.9");
  assert.equal(detail.normalized.orderbook.best_ask, "100.1");
  assert.equal(detail.normalized.tape.window_summary.net_taker_delta_quantity, "1");
  assert.equal(detail.normalized.open_interest.value, "500");
  assert.equal(detail.normalized.funding.rate, "0.0001");
  assert.equal(detail.normalized.candles["5"][0].closed, true);
});

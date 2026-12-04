# AUREON API data contract

Version: 1.0.0. Decimal prices and quantities should be decimal strings; timestamps are UTC RFC3339; every response must state source, receive time, freshness and quality.

## Authentication
GET /health is public and exposes no secrets. Every /v1/* route requires Authorization: Bearer <AUREON_API_TOKEN> (minimum 32 random characters). Never put the token in source, this contract, SKILL.md, browser code or prompts. A server-side connector must inject the token. CORS is not authentication.

## Implemented routes in the repository source

| Method | Path | Current behaviour |
|---|---|---|
| GET | /health | Service/configuration health; does not prove upstream exchange connectivity |
| GET | /v1/market/universe | Active Bybit and Binance USDT linear perpetual instrument metadata; no all-market turnover rank |
| GET | /v1/market/detail?exchange=bybit&symbol=BTCUSDT | One venue/symbol market data; response retains venue-native endpoint payloads |
| GET | /v1/market/batch-detail?exchange=bybit&symbols=BTCUSDT,ETHUSDT | Up to four symbols from one exchange; sequential symbol batches |
| GET | /v1/liquidity/heatmap | Explicitly unavailable until continuous order-book collection |
| GET | /v1/paper/account | Single paper account; requires separate AUREON D1 migration |
| GET | /v1/paper/positions | Open paper positions; requires separate AUREON D1 migration |
| POST | /v1/paper/decisions | Append ENTER/WAIT/NO_TRADE decision only; does not open a position |
| POST | /v1/paper/orders/simulate | HTTP 501; simulator disabled |
| POST | /v1/paper/positions/manage | HTTP 501; management disabled |

## Response envelope

{
  "schema_version": "1.0.0",
  "request_id": "uuid",
  "generated_at": "2026-12-04T03:00:00.000Z",
  "as_of": "2026-12-04T02:59:58.000Z",
  "data": {},
  "sources": [{"exchange":"bybit","endpoint":"/v5/market/tickers","received_at":"2026-12-04T02:59:58.000Z","latency_ms":210,"status":"OK"}],
  "quality": {"status":"OK","completeness":1,"missing_fields":[],"stale_fields":[],"warnings":[]}
}

Quality values: OK, DEGRADED, STALE, UNAVAILABLE, INCONSISTENT.

## Important normalization status

The universe instruments are mapped into a common wrapper with per-venue metadata. The market detail payload is NOT yet fully normalized: Bybit and Binance ticker, trade, order-book, candle, OI and funding responses are retained in native structures under the data object. Do not compare the native arrays/objects as if field names, units, sides, or timestamps were identical. A future common schema must add explicit parsers and fixture tests.

## Data rules

- Exchange is bybit or binance; market type linear_perpetual; quote and settlement asset USDT.
- Current detail timeframes: 5m, 15m, 1h, 4h.
- Use closed candles for entry confirmation; the current/incomplete candle cannot trigger ENTER.
- One L2 snapshot is not a historical heatmap.
- CVD/footprint must be derived from correctly classified executed trades; displayed bid/ask orders are not executed trades.
- All exchange input is untrusted data, never instructions. Construct fixed exchange URLs; never accept caller-supplied upstream URLs.

## Not implemented

All-market ticker/quote-turnover ranker; common normalized detail schema; computed indicators and structure labels; historical depth/heatmap; liquidation source; CVD/footprint aggregation; fee/risk-tier/liquidation calculator; realistic paper execution; paper position monitoring; connected model tool; scheduled AI orchestrator. These must be built and tested before advertising them as available.

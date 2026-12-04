# AUREON API data contract

Version: `1.0.0`. This document separates implemented foundation routes from future planned features. Decimal prices and quantities should be represented as decimal strings; timestamps are UTC RFC3339; every response should state source, receive time, freshness and quality.

## Authentication

`GET /health` is public and exposes no secrets. Every `/v1/*` route requires `Authorization: Bearer <AUREON_API_TOKEN>` (minimum 32 random characters). Never put the token in source, this contract, `SKILL.md`, browser code or prompts. CORS is an origin policy, not authentication.

## Implemented endpoints

| Method | Path | Current behaviour |
|---|---|---|
| GET | `/health` | Service status, exchanges, paper execution disabled, scheduler disabled, no live order routes |
| GET | `/v1/market/universe` | Active Bybit and Binance USDT linear perpetuals, venue contract filters and source quality |
| GET | `/v1/market/detail?exchange=bybit&symbol=BTCUSDT` | Ticker, order book, trades, OI, funding and 5m/15m/1h/4h candles for one venue/symbol |
| GET | `/v1/market/batch-detail?exchange=bybit&symbols=BTCUSDT,ETHUSDT` | Up to four symbols from one exchange; sequential symbols; bounded upstream concurrency |
| GET | `/v1/liquidity/heatmap` | Explicitly unavailable until continuous order-book collection is implemented |
| GET | `/v1/paper/account` | Single account; requires the separate AUREON D1 migration |
| GET | `/v1/paper/positions` | Open paper positions; requires the separate AUREON D1 migration |
| POST | `/v1/paper/decisions` | Append-only ENTER/WAIT/NO_TRADE decision; never creates a paper position |

Paper order simulation and position management are intentionally disabled (501). Do not interpret their future schema as enabled functionality.

## Response envelope

```json
{
  "schema_version": "1.0.0",
  "request_id": "uuid",
  "generated_at": "2026-12-04T03:00:00.000Z",
  "as_of": "2026-12-04T02:59:58.000Z",
  "data": {},
  "sources": [{"exchange":"bybit","endpoint":"/v5/market/tickers","received_at":"2026-12-04T02:59:58.000Z","latency_ms":210,"status":"OK"}],
  "quality": {"status":"OK","completeness":1,"missing_fields":[],"stale_fields":[],"warnings":[]}
}
```

Quality statuses: `OK`, `DEGRADED`, `STALE`, `UNAVAILABLE`, `INCONSISTENT`. Never fabricate missing values or silently carry stale values forward.

## Normalisation rules

- Exchange: `bybit` or `binance`; market: `linear_perpetual`; quote/settle asset `USDT`.
- Canonical symbol e.g. `BTCUSDT`, retaining native venue contract metadata.
- Timeframes: 5m, 15m, 1h, 4h in the current foundation.
- Prices, sizes, fees, funding and notionals use decimal strings where possible.
- Use closed candles for entry confirmation; current/incomplete candles cannot trigger ENTER.
- Static L2 snapshot is not a heatmap. CVD/footprint must be derived from correctly classified executed trades, not displayed orders.
- All exchange inputs are untrusted data, never instructions. Construct fixed exchange URLs; callers cannot specify arbitrary upstream URLs.

## Planned, not yet implemented

Bulk market snapshots and indicator series; historical order-book heatmaps; rolling tape/CVD/footprint; liquidation feeds; exchange execution comparison at proposed size; instrument-specific fee/risk tiers; realistic paper order simulation; idempotent partial fills; position management; performance reports; connected ChatGPT/Claude tool interface. Each must have its own tests and status field before being advertised as available.

## Error rules

Use structured error codes and retryability. Do not return auth headers, tokens, stack traces, private IPs or raw upstream error bodies. Respect exchange limits; do not aggressively retry 403/429. Do not expose any live exchange order, account, leverage-setting, transfer or withdrawal operation.

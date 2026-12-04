# AUREON API capability matrix

This file describes what the current repository foundation actually implements. It is not a claim that the Worker is deployed.

## Current status

- Worker source exists in GitHub; no Cloudflare Worker is confirmed deployed.
- D1 migration exists; no AUREON database is confirmed created or migrated.
- No authenticated ChatGPT/Claude connector exists.
- No Cron schedule is active.
- No live exchange orders or exchange-account endpoints exist.

## Current routes in source

| Route | Current behaviour | Limitation |
|---|---|---|
| GET /health | Public service/configuration health | Does not prove Bybit/Binance outbound connectivity |
| GET /v1/market/universe | Active USDT linear perpetual instrument metadata from both exchanges | Does not include a full all-market quote-volume/liquidity ranking |
| GET /v1/market/detail?exchange=bybit&symbol=BTCUSDT | One venue/symbol detail request | Returns venue-native payload objects, not a complete common normalized schema |
| GET /v1/market/batch-detail?exchange=bybit&symbols=BTCUSDT,ETHUSDT | Up to four symbols on one exchange; bounded sequential symbol batches | Not a ten-coin cross-exchange scanner |
| GET /v1/liquidity/heatmap | Returns UNAVAILABLE | No continuous order-book history collector |
| GET /v1/paper/account | Reads single account | Requires AUREON D1 migration |
| GET /v1/paper/positions | Reads open paper positions | Requires AUREON D1 migration |
| POST /v1/paper/decisions | Appends ENTER/WAIT/NO_TRADE decision journal row | Does not create order or position |
| POST /v1/paper/orders/simulate | HTTP 501 | Execution engine disabled |
| POST /v1/paper/positions/manage | HTTP 501 | Position management engine disabled |

All /v1 routes require the AUREON bearer token. The token must be injected by a server-side connector, not placed in a browser bundle, Skill file, prompt, or public repository.

## Required before claiming complete analysis

1. All-market ticker/24h statistics endpoint for both venues and an actual top-ten universe ranking.
2. Common normalized schema for tickers, order books, trades, candles, OI, funding, mark/index prices, contract rules and timestamps.
3. Explicit candle-close flags and freshness calculation per field.
4. Historical order-book collector for a genuine rolling liquidity heatmap.
5. Verifiable liquidation source or explicit UNAVAILABLE status.
6. Correctly computed CVD/footprint/tape metrics with documented trade-side classification.
7. Fee schedule, depth-based slippage, instrument precision, risk tiers, initial/maintenance margin and exchange-specific liquidation checks.
8. Server-side ChatGPT/Claude tool connection with secrets stored securely.
9. Realistic paper order simulator: market/limit/stop-market, no-fill, partial-fill, queue approximation, fees, funding, slippage, rounding, idempotency and P&L reconciliation.
10. Paper position monitor and journal reconciliation.
11. Scheduled analysis orchestrator that invokes a model through an approved API/tool integration and stores the report.
12. Resource/usage telemetry and failure alerting.

Until these items are built and validated, the system is a market-data foundation plus an analyst playbook—not a completed autonomous trading desk.

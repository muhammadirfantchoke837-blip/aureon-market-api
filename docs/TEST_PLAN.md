# AUREON implementation and release test plan

## Gate 0 — local foundation
- [x] Worker route allowlist and public health response.
- [x] Bearer token required for all `/v1/*` routes.
- [x] Public Bybit/Binance GET adapters only.
- [x] D1 schema for exactly one paper portfolio and journal.
- [x] Heatmap marked unavailable without continuous sampling.
- [x] Realistic simulator returns disabled status until tested.
- [x] Unit/safety tests for validation, auth, CORS, data gaps and route restrictions.

## Gate 1 — preview/exchange validation
- [ ] Run `npm test`, `npm run typecheck` and Wrangler dry-run.
- [ ] Test current Bybit/Binance instrument responses and pagination.
- [ ] Confirm active USDT-settled linear perpetuals, native symbols, tick/step, min quantity/notional and funding intervals.
- [ ] Validate candle units/timestamps and only use closed candles for triggers.
- [ ] Test 403/429/5xx, malformed JSON, timeout, missing fields and partial exchange outage.
- [ ] Ensure an unavailable venue results in DEGRADED/UNAVAILABLE, never copied values from the other exchange.
- [ ] Verify no API key or signed header is sent upstream.

## Gate 2 — data quality and resource budgets
- [ ] Measure subrequests, CPU, response time, bytes and exchange request weight per route.
- [ ] Preserve bounded symbol batch and upstream concurrency.
- [ ] Test source timestamps, stale fields, inconsistent prices and exchange clock skew.
- [ ] Add bounded caching/backoff/circuit breakers; do not aggressively retry 403/429.
- [ ] Do not enable scheduled snapshots until request/storage budgets are understood.

## Gate 3 — realistic paper simulator (not enabled)
- [ ] Deterministic market book-walk and limit queue approximation.
- [ ] Conservative no-fill rules when depth/queue evidence is missing.
- [ ] Stop-market trigger, slippage and adverse fill model.
- [ ] Partial fills, residual quantity and idempotency.
- [ ] Configured maker/taker fee schedules and funding settlements.
- [ ] Tick/step/minimum-notional rounding.
- [ ] Exchange-specific initial/maintenance margin and risk tiers.
- [ ] Liquidation and stop-versus-liquidation buffer tests.
- [ ] Atomic one-open-position and P&L reconciliation.

## Gate 4 — operational security
- [ ] Independent Worker and D1 confirmed.
- [ ] App token stored as Cloudflare secret; never committed or sent to browser.
- [ ] Exact CORS allowlist and rate limiting.
- [ ] No exchange trading keys, signed endpoints or live trading routes.
- [ ] D1 recovery process and redacted observability reviewed.
- [ ] Cron remains empty until separately approved.

## Gate 5 — paper observation
- [ ] Observe at least 30 calendar days and a meaningful sample of paper trades.
- [ ] Track net expectancy, profit factor, drawdown, MAE/MFE, fills and regime breakdown.
- [ ] Record WAIT/NO TRADE opportunities to reduce selection bias.
- [ ] Freeze strategy version for each evaluation window.
- [ ] Run walk-forward and out-of-sample testing before changing risk tiers.
- [ ] Real account remains shadow/read-only; no real execution in this project.

A successful CI run does not prove live exchange connectivity, profitability, trading readiness or production deployment.

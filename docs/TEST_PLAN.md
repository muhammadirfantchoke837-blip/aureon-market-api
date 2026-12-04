# AUREON release gates

## Gate 0 — source / protocol foundation
- [x] Bybit/Binance public GET-only adapters.
- [x] Active USDT linear perpetual universe and top-ten liquidity shortlist.
- [x] Normalized ticker, depth snapshot, tape-window delta, OI, funding and candles.
- [x] Public data-only fallback routes; no public paper-account or journal access.
- [x] Authenticated current MCP 2026-07-28 stateless endpoint and legacy handshake support.
- [x] Single paper-account schema and decision journal.
- [x] CI with 34 passing tests, Skill validation, MCP syntax and manual-only deployment validation.

## Gate 1 — Cloudflare setup and live exchange connectivity
- [ ] Create separate aureon-paper-db and aureon-market-api Worker.
- [ ] Add CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and AUREON_API_TOKEN GitHub secrets.
- [ ] Run manual AUREON Cloudflare deploy workflow.
- [ ] Verify deployed health, MCP discovery/tools, public rank endpoint and D1 single account.
- [ ] Measure live Bybit/Binance reachability from Cloudflare; test regional 403/451/429 and partial outages.

## Gate 2 — market data and analysis quality
- [ ] Verify contract pagination and active market list completeness.
- [ ] Verify ranking coverage, all-market turnover and venue comparison.
- [ ] Verify candle timestamps/closed flags and source freshness.
- [ ] Validate normalized depth, trade aggressor sides, OI/funding fields and units.
- [ ] Add per-field exchange source timestamps and stale-data rejection.
- [ ] Add continuous order-book collector for true historical liquidity heatmaps.
- [ ] Add verified liquidation source or retain UNAVAILABLE.
- [ ] Add documented multi-window CVD/footprint aggregation.
- [ ] Measure Worker CPU/subrequests/response size/latency and D1 usage.

## Gate 3 — realistic paper simulator (disabled)
- [ ] Depth/book-walk market fills.
- [ ] Limit no-fill, partial-fill, crossing and conservative queue approximation.
- [ ] Stop-market execution and adverse slippage.
- [ ] Venue tick/step/minimum-notional rounding.
- [ ] Configured maker/taker fees and funding settlement.
- [ ] Server-side risk budget and dynamic size enforcement.
- [ ] Venue-specific isolated margin, maintenance margin, risk tiers and liquidation buffers.
- [ ] Idempotency, atomic single-position constraint, fill ledger and P&L/equity reconciliation.
- [ ] Deterministic simulator tests before enabling the routes.

## Gate 4 — paper position monitoring / learning
- [ ] Five-minute monitor with mark, stop, TP and trailing transitions.
- [ ] TP1/TP2/TP3 partial exits.
- [ ] Daily loss lockout and two-consecutive-loss pause enforced server-side.
- [ ] Win rate, expectancy, profit factor, drawdown, R multiple, MAE/MFE and per-regime/venue analytics.
- [ ] Versioned strategy and walk-forward/out-of-sample risk unlock process.

## Gate 5 — assistant connection and schedules
- [ ] Connect Claude remote MCP and enable the portable Skill; test web/Desktop/mobile.
- [ ] For paid Claude Cowork, create 08:00 PKT daily scheduled task using docs/COWORK_SCHEDULE_TASK_PROMPT.md.
- [ ] For eligible ChatGPT workspaces, test custom MCP on web; ChatGPT Free uses public web-browsing routes and cannot access private journal.
- [ ] Verify scheduled tasks report blocked/degraded feeds without fabricating data.
- [ ] Enable five-minute monitoring only after Gate 3 and Gate 4 pass.

A CI pass or scheduled run does not establish profitability or readiness for real money.

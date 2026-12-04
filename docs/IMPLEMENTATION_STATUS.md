# AUREON implementation status — 4 December 2026

## Implemented in the public repository
- Portable AUREON analyst Skill and setup/scheduling instructions.
- One Cloudflare Worker source and one D1 schema for a single 100 USDT paper portfolio.
- Bybit V5 and Binance USDⓈ-M public GET-only adapters.
- Active USDT linear-perpetual contract universe discovery.
- Top-ten liquidity shortlist using combined 24h quote turnover, observed top-of-book spread and venue availability.
- Normalized ticker, order-book snapshot, returned-window tape/taker delta, OI, funding and candle fields alongside raw venue payloads.
- Public market-data GET fallback routes for ChatGPT Free; no account/journal data is public.
- Authenticated remote MCP endpoint with current stateless 2026-07-28 request metadata and legacy initialize compatibility.
- Single-account and paper decision-journal D1 schema.
- Manual-only Cloudflare deployment workflow; no push/PR deploy and no Cron.
- Claude Cowork scheduled-task prompt and ChatGPT Free daily-task prompt.
- Latest GitHub CI: 34 tests passed, Skill validation passed, MCP syntax passed, manual-deploy guard passed (run 47317218874).

## Not deployed / requires account setup
- User must create the separate Cloudflare D1 database and AUREON Worker, create a scoped Cloudflare API token, add GitHub repository secrets, and run the manual deploy workflow.
- No AUREON Worker/D1 deployment or live connector is confirmed yet.
- No ChatGPT or Claude account connector has been connected.

## Features still disabled or incomplete
- Realistic paper execution engine, simulated fills, partial TP execution, fee/funding/P&L accounting, stop/TP fills and position management.
- Five-minute paper position monitoring.
- Historical order-book capture / real liquidity heatmaps.
- Verified liquidation feed and longer-window CVD/footprint aggregation.
- Exact account-specific fee schedule and exchange margin/liquidation calculators.
- Automatic equity/performance reconciliation and strategy analytics.

## Safe operating meaning
- AI can produce a qualified trade proposal and journal ENTER/WAIT/NO_TRADE decisions.
- Until simulator is implemented and confirms an actual fill, label every qualified signal ENTER PROPOSAL — NOT EXECUTED; do not imply there is an open position.
- No live exchange order endpoints exist and no exchange trading keys are used.
- Cron remains disabled. Five-minute monitoring and exact 08:00 server scheduling are not active.
- A successful CI run proves repository checks only, not live connectivity, profitability, deployment or real-money readiness.

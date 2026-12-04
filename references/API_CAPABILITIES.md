# AUREON API capability matrix — current source

This file describes repository source. It does not prove a Worker has been deployed.

## Implemented in source
- GET /health — public process/config health; does not prove live exchange reachability.
- GET /v1/market/universe — active USDT linear perpetual instrument metadata.
- GET /v1/market/rank — up to ten active contracts ranked by combined Bybit/Binance 24h quote turnover, observed top-of-book spread and venue availability. Liquidity shortlist only; not a signal.
- Public GET /public/v1/market/universe, /public/v1/market/rank, /public/v1/market/detail, /public/v1/market/batch-detail, /public/v1/liquidity/heatmap-status — same public market-data responses without the application token; no account data or writes. Use this only as the ChatGPT Free/browser fallback.
- GET /v1/market/detail — native payload plus normalized ticker, order-book snapshot, returned-window tape delta, OI, funding and candles.
- GET /v1/market/batch-detail — up to four symbols on one exchange per request.
- GET /v1/liquidity/heatmap — explicit UNAVAILABLE until continuous depth sampling exists.
- GET /v1/paper/account and /v1/paper/positions — require separate AUREON D1.
- POST /v1/paper/decisions — journal only; does not open position or order.
- POST /mcp — stateless remote MCP; Authorization: Bearer or x-api-key. Exposes only paper-safe market tools and decision journal.
- MCP tools: aureon_check_health, aureon_rank_usdt_perpetuals, aureon_get_market_detail, aureon_get_market_batch, aureon_heatmap_status, aureon_get_paper_account, aureon_get_open_paper_positions, aureon_log_paper_decision.

## Not implemented / not deployed
- No AUREON Worker or D1 confirmed deployed/created.
- No connector is connected to a ChatGPT or Claude account.
- No historical order-book heatmap collector.
- No verified liquidation feed.
- No cumulative CVD/footprint history.
- No realistic paper order execution, position monitor or equity reconciliation.
- No scheduled model orchestrator. Cloudflare Cron alone cannot invoke a consumer ChatGPT/Claude subscription. Unattended reports require a separately billed OpenAI or Anthropic API key.
- Market liquidity score is only an initial filter. The final trade-quality score is still computed by the analyst using detailed evidence.

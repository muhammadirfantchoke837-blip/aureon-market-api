# AUREON API data contract v1.1

## Public MCP mode

`POST /mcp` without credentials exposes market-data-only tools (health, ranking, detail, batch detail and heatmap status). It cannot read the paper account or write the journal. When a valid server-side application token is supplied, the protected tool definitions become available. Do not configure public credentials in a client.

## Authentication
GET /health is public. All /v1/* and POST /mcp require Authorization: Bearer <AUREON_API_TOKEN> or x-api-key: <AUREON_API_TOKEN>. Store the random 32+ character token as a Cloudflare Worker secret and in the connector's private request headers. Do not include it in GitHub, prompts, Skill files, browser code or screenshots.

## Implemented REST routes in source
| Method | Path | Current behaviour |
|---|---|---|
| GET | /health | Config/process health; does not prove exchange connectivity |
| GET | /v1/market/universe | Active Bybit/Binance USDT linear perpetual metadata |
| GET | /v1/market/rank | Up to ten candidates ranked by turnover, top-of-book spread and venue coverage |
| GET | /v1/market/detail | Native payload plus common normalized ticker, book, tape delta, OI, funding and candles |
| GET | /v1/market/batch-detail | Up to four symbols per exchange request |
| GET | /v1/liquidity/heatmap | UNAVAILABLE until continuous order-book history exists |
| GET | /v1/paper/account | Single paper account; D1 required |
| GET | /v1/paper/positions | Open paper position; D1 required |
| POST | /v1/paper/decisions | Append decision only; no order/position |
| POST | /v1/paper/orders/simulate | HTTP 501; simulator disabled |
| POST | /v1/paper/positions/manage | HTTP 501; manager disabled |

## Remote MCP
POST /mcp. Supports current stateless MCP 2026-07-28 (server/discover, per-request _meta, MCP-Protocol-Version, Mcp-Method, Mcp-Name and cache hints) and legacy initialize clients on 2025-03-26, 2025-06-18 and 2025-11-25. Authentication uses Authorization Bearer or x-api-key. Tools include health, top-ten liquidity shortlist, market detail/batch, heatmap status, paper account/positions and journal-only decision logging. No live exchange trading tool exists.

## Normalized market detail
- ticker: last/mark/index/bid/ask, 24h quote/base volume, 24h change ratio, funding/next funding where available.
- orderbook: normalized bid/ask levels, top prices, spread bps, depth notionals and imbalance for returned snapshot.
- tape: timestamped trades and aggressor side; returned-window buy/sell quantity and net delta. Not cumulative historical CVD.
- OI/funding: latest returned values and source timestamps where available.
- candles: OHLCV, quote volume, timestamps and closed flag for 5m/15m/1h/4h.

Native exchange fields are retained alongside normalized representation. Validate timestamps, units and completeness before cross-exchange comparisons.

## Ranking score
The shortlist uses combined 24h USDT quote turnover, best observed top-of-book spread and venue coverage. The score is only a liquidity ranking, not the AUREON 0–10 trade-quality score, signal or probability of profit.

## Still missing
Historical order-book heatmap, liquidation source, larger-window CVD/footprint, exact fee schedules, margin/risk-tier/liquidation calculator, realistic paper simulator, monitoring, secure model scheduler/orchestrator and deployed/verified Worker/D1.

# AUREON API capability matrix — current source

This file describes repository source, not a deployed service.

## Public, unauthenticated market tools
- POST /mcp — public MCP connector; unauthenticated tool list contains only market-data tools.
- GET /public/v1/market/universe
- GET /public/v1/market/rank
- GET /public/v1/market/detail
- GET /public/v1/market/batch-detail
- GET /public/v1/liquidity/heatmap-status
- Public tools: health, top-ten liquidity ranking, market detail, batch detail, heatmap status.
- The public surface never exposes paper-account or journal data.

## Protected paper routes
- GET /v1/paper/account — requires AUREON bearer token.
- GET /v1/paper/positions — requires AUREON bearer token.
- POST /v1/paper/decisions — requires AUREON bearer token; append-only decision journal, not a paper order/fill.
- Protected MCP tools only appear if a valid application token is supplied to /mcp. Native custom connector credential support varies; the default connector intentionally uses public tools only.

## Market capabilities
- Active USDT linear perpetuals on Bybit and Binance.
- Top-ten liquidity shortlist by combined 24h quote turnover, top-of-book spread and venue coverage.
- Normalized ticker, current order-book snapshot, returned-window tape delta, OI, funding and candles, retaining raw venue payload.
- Detail batches are up to four symbols per exchange request.
- Heatmap is UNAVAILABLE until a rolling depth collector exists.
- Verified liquidation data and cumulative CVD/footprint history are not implemented.

## Paper status
- Single 100 USDT D1 schema exists.
- Simulator and position manager return 501 and are disabled.
- Five-minute monitor is not implemented.
- Qualified setup must be labelled ENTER PROPOSAL — NOT EXECUTED until a tested simulator records a fill.
- No real exchange order routes or exchange API keys exist.

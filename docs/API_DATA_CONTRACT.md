# AUREON API data contract v1.2

This contract describes current source code. It does not prove a Worker or database has been deployed.

## Public read-only MCP connector
`POST /mcp` works without authentication and exposes only public market-data tools: health, top-ten liquidity ranking, market detail, bounded batch detail and heatmap status. It never exposes private paper-account or journal tools in unauthenticated mode.

The connector is suitable for Claude remote MCP and eligible ChatGPT custom-MCP workspaces without entering a token into the client. ChatGPT Free can also use public REST market-data routes with browsing.

## Protected paper REST
`GET /v1/paper/account`, `GET /v1/paper/positions` and `POST /v1/paper/decisions` require the AUREON application token (`Authorization: Bearer` or `x-api-key`). Do not put this token into the public Skill or ordinary chat. The default public MCP tool list does not include these routes.

## REST endpoints present in source

| Method | Path | Behaviour |
|---|---|---|
| GET | /health | Process/config health; does not prove exchange connectivity |
| GET | /public/v1/market/universe | Public active USDT linear perpetual metadata |
| GET | /public/v1/market/rank | Up to ten candidate liquidity shortlist |
| GET | /public/v1/market/detail | Normalized detail and raw native data |
| GET | /public/v1/market/batch-detail | Up to four symbols from one exchange |
| GET | /public/v1/liquidity/heatmap-status | UNAVAILABLE until continuous order-book capture |
| GET | /v1/paper/account | Protected single paper account; D1 required |
| GET | /v1/paper/positions | Protected open positions; D1 required |
| POST | /v1/paper/decisions | Protected journal-only decision; no order or position |
| POST | /v1/paper/orders/simulate | HTTP 501; simulator disabled |
| POST | /v1/paper/positions/manage | HTTP 501; manager disabled |

## Market detail normalization
- Ticker: last/mark/index/bid/ask, 24h quote/base volume, 24h change, funding/next funding where supplied.
- Order book: bid/ask levels, best prices, spread bps, snapshot depth notionals and imbalance.
- Tape: returned recent trades with aggressor-side classification and returned-window taker delta. This is not cumulative historical CVD.
- Open interest/funding: latest returned observations and timestamp where the venue supplies one.
- Candles: OHLCV, quote volume, timestamps and closed flag for 5m/15m/1h/4h.
- Original exchange-native data is retained alongside normalized values. Check units, timestamps and completeness before cross-exchange comparisons.

## Ranking semantics
The top-ten shortlist uses combined Bybit/Binance 24h USDT quote turnover, observed top-of-book spread and venue availability. It is a liquidity shortlist, not a trade-quality score, probability of profit or signal.

## Not implemented
Historical order-book heatmap, verified liquidation source, longer-window CVD/footprint, actual fee schedules, venue risk-tier/liquidation calculator, realistic paper simulator, five-minute position manager, journal reconciliation, OAuth-secured private MCP and automated model scheduler.

No live exchange order, transfer or withdrawal routes exist.

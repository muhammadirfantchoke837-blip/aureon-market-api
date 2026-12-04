# AUREON API architecture

## Scope

AUREON is a separate Cloudflare Worker and D1 database. It does not reuse or modify `edgedesk-paper-api`, its database, secrets, schedules or deployment. First release: read-only public market data plus an append-only paper-decision journal. Realistic simulated execution is a later gated module.

## Components

1. `aureon-market-api`: authenticated JSON service, data normalisation, freshness/quality metadata and bounded upstream requests.
2. Bybit V5 public-market adapter; no signed or private account endpoints.
3. Binance USDⓈ-M public-market adapter; no API-key headers, signed requests or trade/account endpoints.
4. `aureon-paper-db`: exactly one $100 USDT paper portfolio and its journal, positions, fills and events.
5. Portable `SKILL.md`: ChatGPT/Claude analyst playbook. Worker does not invent trade signals.
6. ChatGPT/Claude connection: use supported authenticated tools when available; otherwise supply a fresh JSON snapshot manually. Never put the application token in the skill or prompt.

## Current implemented data path

- `GET /health` — public, non-secret health.
- `GET /v1/market/universe` — current eligible active USDT linear perpetuals on both exchanges.
- `GET /v1/market/detail` — one symbol and one exchange.
- `GET /v1/market/batch-detail` — up to four symbols, one exchange per request, processed sequentially; each symbol adapter uses up to four concurrent upstream calls.
- `GET /v1/liquidity/heatmap` — explicitly `UNAVAILABLE` until a continuous order-book collector exists.
- `GET /v1/paper/account`, `/v1/paper/positions` — require D1 migration.
- `POST /v1/paper/decisions` — journals ENTER/WAIT/NO_TRADE only; does not create a position.
- Paper order simulation and management return HTTP 501 until a separate tested simulator is approved.

## Cloudflare resources

- Worker: `aureon-market-api`.
- D1: `aureon-paper-db`.
- First deployment has `crons: []`; no scheduler is enabled.
- Add market snapshot scheduling only after exchange connectivity, subrequest/CPU/bytes budgets and freshness are measured.
- Historical heatmaps need continuous depth sampling and appropriate storage; a single snapshot is not enough. Consider a Durable Object/stream collector and R2 for long-running raw depth archives.

A Cloudflare Cron can collect data but cannot cause a ChatGPT Free conversation to run. Automated model analysis requires a supported authenticated app/API integration and eligible account. Otherwise use the portable skill manually with a fresh API response.

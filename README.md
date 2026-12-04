# AUREON Market API

A standalone, paper-only Cloudflare Worker for read-only Bybit and Binance USDT perpetual market data, with a single $100 USDT paper portfolio planned behind explicit safety gates.

## Safety status

- Exchange integration is public market-data GET only. No exchange API keys or signed requests are used.
- No live order placement, account trading, transfers, withdrawals, or leverage-setting endpoints exist.
- One $100 USDT paper portfolio is the only portfolio.
- Paper execution, Cron schedules, and production deployment remain disabled until their separate validation gates pass.
- Liquidity heatmaps are reported unavailable until continuous order-book collection exists.
- Never commit API tokens, Cloudflare secrets, `.dev.vars`, or account credentials.

## Repository

This repository is currently public. It contains source and reusable documentation only; it must never contain credentials, private market/account data, or production secrets. The analyst playbook is portable and may be used with ChatGPT or Claude, but live API access still requires an approved secure connection.

## Foundation files

- `src/` — Worker routing, exchange adapters, input validation.
- `migrations/` — isolated AUREON D1 schema; not applied to any database yet.
- `tests/` — unit and safety tests.
- `SKILL.md` — portable AUREON analyst playbook.
- `docs/` — architecture, API contract, report format, security model and test plan.
- `.github/workflows/ci.yml` — syntax and test validation only; it does not deploy.

## Local checks

Requirements: Node.js 22+.

```bash
npm install
npm run typecheck
npm test
```

## Cloudflare status

No AUREON Worker or D1 database has been created or deployed by this repository bootstrap. `wrangler.jsonc` intentionally contains a database-ID placeholder. Replace it only after creating the separate `aureon-paper-db` database. Keep Cron triggers empty during initial validation.

See `docs/ARCHITECTURE.md`, `docs/SECURITY_MODEL.md`, and `docs/TEST_PLAN.md` before deployment.

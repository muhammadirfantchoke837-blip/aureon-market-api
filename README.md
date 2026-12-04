# AUREON Market API

A standalone, paper-only Cloudflare Worker for read-only Bybit and Binance USDT perpetual market data, with a single 100 USDT paper portfolio behind explicit release gates.

## Safety
- Exchange access is public market-data GET only. No exchange API keys or signed requests.
- No live order placement, amendment, cancellation, transfers, withdrawals, or leverage-setting endpoints.
- One 100 USDT paper portfolio only.
- Paper execution, Cron schedules and deployment remain disabled until separately reviewed and validated.
- Never commit API tokens, Cloudflare secrets, .dev.vars, .env, private account data or private trading journals.
- Repository is public so the portable analyst Skill and generic source can be reused. Keep all secrets outside GitHub.

## Main files
- SKILL.md — portable AUREON analyst playbook.
- references/ — API capability matrix, risk policy, report template and usage/scheduling guidance.
- src/ — Cloudflare Worker routing, Bybit/Binance read-only adapters, validation.
- migrations/ — AUREON-only D1 schema.
- tests/ — unit and safety tests.
- docs/ — architecture, security model, API contract, release test plan and implementation status.
- .github/workflows/ci.yml — syntax and tests only; no deployment.

## Local checks
Requirements: Node.js 22+.
Run:
- npm install
- npm run typecheck
- npm test
- npm run validate:skill

## How to use the Skill
Download the packaged Skill ZIP from the `aureon-intraday-analyst-skill` artifact on the latest successful AUREON CI run. The standalone Skill is also in SKILL.md. Read references/USAGE_AND_SCHEDULES.md and docs/SCHEDULE_TASK_PROMPT.md. Use RUN AUREON to request a current analysis. The Skill is a playbook, not a scheduler, API connector or exchange client. Live data requires a supported server-side AUREON connector or a verified fresh data packet.

## Current implementation status
See docs/IMPLEMENTATION_STATUS.md. The current foundation does not yet perform a true full-market top-ten scan, normalize all market detail payloads, produce historical heatmaps, run paper fills, monitor positions, or schedule AI analysis. It must say WAIT / DATA CONNECTION NOT READY where appropriate.

## Cloudflare
Worker: aureon-market-api. D1: aureon-paper-db. wrangler.jsonc intentionally contains a placeholder database ID. Replace it only after creating the separate AUREON D1 database. Keep Cron empty. Never point AUREON at EdgeDesk's Worker or D1.


## Cloudflare deployment
Follow docs/CLOUDFLARE_DEPLOYMENT.md. Create the separate D1, create the Worker, add three GitHub Actions secrets and run the manual-only workflow. It never enables Cron or paper execution.


## Daily scheduling
For Claude Cowork paid plans, use docs/COWORK_SCHEDULE_TASK_PROMPT.md and schedule daily at 08:00 Asia/Karachi after connecting MCP. ChatGPT Free uses docs/SCHEDULE_TASK_PROMPT.md and public market-data fallback with flexible daily windows only.


## Daily scheduling
Claude Cowork paid scheduled tasks can use connected Skills and connectors. Upload the Skill, connect the public AUREON MCP server, and use `docs/COWORK_SCHEDULE_TASK_PROMPT.md` in a daily task. ChatGPT Free uses `docs/SCHEDULE_TASK_PROMPT.md` and public market-data browsing only.


**Public connector limitation:** current equity, open positions and journal are private and not available from the default public MCP connector. Reports use 100 USDT initial reference equity and label account state NOT CONNECTED. No simulator or five-minute monitor is active.

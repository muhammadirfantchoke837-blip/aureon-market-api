# Public GitHub repository publishing and safety checklist

The repository `aureon-market-api` is public so its portable analyst skill and source can be reused from other ChatGPT accounts and Claude.

- Publish only code, reusable instructions, tests, schemas and non-sensitive examples.
- Never commit `AUREON_API_TOKEN`, Cloudflare secrets, exchange keys, `.dev.vars`, `.env`, private account data or private market snapshots.
- Keep D1 ID and allowed-origin placeholders until the separate AUREON Cloudflare resources exist.
- Do not add deployment credentials or a deploy workflow until separately reviewed.
- Keep Cron triggers empty until data quality, request budgets, monitoring and recovery are tested.
- Protect `main`; require `AUREON CI / validate`; keep Actions contents permission read-only.
- Enable secret scanning and push protection where available.

A CI pass does not create a Worker or D1. Create a new `aureon-paper-db` only after review, apply the migration only to that database, and store the app token with `wrangler secret put`. Never point AUREON at EdgeDesk's database.

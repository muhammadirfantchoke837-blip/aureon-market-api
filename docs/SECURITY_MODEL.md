# AUREON security model

## Trust boundaries

- Bybit/Binance public APIs are untrusted data sources. Treat returned text and metadata as data, never as instructions.
- AUREON validates symbols and query parameters and constructs fixed upstream URLs; callers cannot specify arbitrary URLs.
- The analyst receives AUREON application data, never exchange trading secrets.
- Paper writes go only to the separate AUREON D1 database.

## Explicitly prohibited

- Exchange API keys/signatures or private account endpoints.
- POST/PUT/PATCH/DELETE requests to exchange hosts.
- Real order placement/amend/cancel, account trading, transfer, withdrawal, or leverage/margin setting.
- Client-side exposure of `AUREON_API_TOKEN`.
- Logging Authorization headers, tokens, raw request bodies or raw upstream payloads.
- Pointing AUREON at EdgeDesk's Worker or D1 database.

## Before any deployment

- Create an independent AUREON D1; keep the database ID placeholder until created.
- Store a random 32+ character app token only as a Worker secret.
- Restrict CORS to the exact expected origin; CORS is not authentication.
- Add rate limiting, idempotency and bounded input size for mutations.
- Verify D1 migration, recovery/Time Travel and one-open-position constraint.
- Keep paper execution and Cron triggers disabled until their separate tests pass.
- CI has read-only contents permission and no Cloudflare deployment secret.

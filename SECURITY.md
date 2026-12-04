# Security Policy

## Scope

AUREON is a read-only public-market-data service with a simulated paper ledger. It must not hold exchange credentials or submit live orders.

## Reporting

Do not publish API tokens, Cloudflare secrets, personal account data, or exploitable details in public issues. For a suspected vulnerability, contact the repository owner privately through GitHub's private vulnerability reporting feature, when enabled.

## Security invariants

- No exchange API keys or signed exchange requests.
- No live order placement, amendment, cancellation, transfers, or withdrawals.
- All versioned API routes require an AUREON application token.
- Secrets are stored as Cloudflare Worker secrets, never in source control.
- Production deployment and Cron schedules remain disabled until separately reviewed and approved.
- Paper execution must remain disabled until fill, fee, funding, margin, liquidation, idempotency, and accounting tests pass.

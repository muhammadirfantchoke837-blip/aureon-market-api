# AUREON Cloudflare deployment guide

This workflow is manual-only. It does not run on push, pull request or schedule. It deploys a separate Worker and applies only the AUREON migration. It does not touch EdgeDesk.

## 1. Create the separate D1 database
In Cloudflare Dashboard, open Storage & Databases > D1 SQL Database and create a database named aureon-paper-db. Copy its UUID. Do not use edgedesk-paper-db. Leave it empty; the workflow applies migrations/0001_init.sql.

## 2. Create the separate Worker
In Cloudflare Workers & Pages, create a Worker named aureon-market-api and enable its workers.dev hostname. Keep it separate from edgedesk-paper-api. Record the exact workers.dev URL.

## 3. Create a Cloudflare API token
Create an Account API Token with the minimum permissions needed to deploy this existing Worker and apply the D1 migration:
- Workers Scripts Write / Workers Editor for aureon-market-api.
- D1 Read and D1 Write for aureon-paper-db.

If your account requires Workers Admin to create a Worker resource, create the empty Worker in the Dashboard first, then use the narrower deployment permission. Do not use your Global API Key.

Official Cloudflare references:
- https://developers.cloudflare.com/workers/authorization/
- https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/list/
- https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/create/

## 4. Generate the AUREON application token
In PowerShell, run:
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$AUREON_TOKEN = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
$AUREON_TOKEN

Save the generated value in a password manager. Do not paste it into a chat, SKILL.md, source code, GitHub file, screenshot or issue.

## 5. Add three GitHub Actions secrets
Open repository Settings > Secrets and variables > Actions and add:
- CLOUDFLARE_API_TOKEN — the Cloudflare API token from step 3.
- CLOUDFLARE_ACCOUNT_ID — your Cloudflare Account ID.
- AUREON_API_TOKEN — the random value generated in step 4.

The workflow stores AUREON_API_TOKEN on the Worker as a secret. Do not add exchange API keys.

## 6. Run the manual deployment
Open GitHub Actions > AUREON Manual Cloudflare Deploy > Run workflow:
- confirmation: DEPLOY_AUREON
- d1_database_id: the UUID from step 1
- worker_url: the exact workers.dev URL from step 2

It runs all tests, configures the D1 UUID only inside the runner, applies only the AUREON migration, deploys the Worker, stores the app token as a Worker secret, and verifies the health route, paper account, public market ranking and MCP tools.

No Cron is enabled and paper order simulation remains disabled.

## 7. Connect an assistant
MCP URL: https://aureon-market-api.<your-workers-subdomain>.workers.dev/mcp

Claude: add a custom remote connector and set request header x-api-key to the AUREON token in Claude's secure connector configuration.

Eligible ChatGPT Business / Enterprise / Edu workspaces: add the remote MCP server and configure bearer authentication. ChatGPT Free uses public read-only market-data routes through web browsing; that fallback cannot access the paper account or journal.

Keep the token private. Never place it in the Skill or normal chat.

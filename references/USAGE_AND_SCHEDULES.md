# AUREON — simple operating guide

## What the parts do

1. SKILL.md is the analyst's playbook. It tells ChatGPT or Claude how to analyse and what safety rules to follow.
2. AUREON Market API is the data provider. It retrieves Bybit and Binance public market data.
3. The paper database stores the one 100 USDT paper account, decisions, simulated orders, fills and results.
4. The scheduler starts a run at a chosen time. It does not make the skill or data connector appear automatically.
5. ChatGPT or Claude is the analyst. It must have an approved connected tool or a fresh data packet.

## Manual start

1. Open a new chat in ChatGPT or Claude.
2. Upload/enable the AUREON Skill, or attach SKILL.md as instructions if native Skills are not available.
3. Ensure the AUREON data connector exists and is authenticated server-side. Do not paste the API token into chat.
4. Type: RUN AUREON.
5. The analyst checks health/data quality, assesses BTC/ETH, screens candidates, scores setups, calculates risk and reports ENTER/WAIT/NO TRADE.
6. Review the report. When the simulator is not enabled, the report cannot claim a paper fill.

Other commands:
- CHECK AUREON DATA — connection and freshness only.
- REVIEW AUREON — review journal and performance; no new position.
- EXPORT AUREON REPORT — reformat the latest verified results.

## ChatGPT skill availability

OpenAI's current Skills help page lists eligible Business, Enterprise, Healthcare and Edu workspaces, subject to availability and admin settings. If Skills is unavailable in your account, use the SKILL.md file in the conversation or add its instructions to a reusable Project. A Project/file attachment alone does not create an API connection.

To upload where Skills are supported: sidebar Plugins → Skills → Add → Upload from your computer. Review the upload scan and enable the Skill.

## Claude skill availability

Anthropic currently documents custom Skills on claude.ai for Free, Pro, Max, Ultra, Team and Enterprise, provided Code execution and file creation is enabled. Go to Settings → Capabilities, enable Code execution and file creation, then Customize → Skills → + Create skill → Upload a skill and select the AUREON ZIP. Enable it in the Skills list.

For Claude Code, place the skill folder in the relevant personal or project skills directory as described by Anthropic. Claude API Skills need an explicit tool connection; the Skill itself is not a network client.

## What each run actually does

A run can only analyse fields it has received. It must report source timestamps, missing feeds and confidence. The current API foundation does not yet include a full-universe ticker ranking, normalized cross-exchange detail schema, historical heatmap, complete liquidation source, connected model tool, or working paper execution engine. Until these are completed, a run is limited and must not claim to be a full AUREON trade desk.

## Scheduling in ChatGPT

ChatGPT Scheduled tasks are separate from Skills:
1. Open Scheduled in the sidebar and choose New task.
2. Give the task the prompt in SCHEDULE_TASK_PROMPT.md.
3. Choose a daily recurrence and enable notifications.
4. Review each run in Scheduled; pause or edit the task there.

Current OpenAI help says Free accounts can have up to three active tasks, with recurring tasks no more than once daily and flexible windows such as morning/afternoon/night. Exact-time scheduling and hourly recurrence require an eligible paid plan. Scheduled tasks do not support GPTs and cannot access files uploaded or stored in a Project. Therefore, with a Free account, paste the necessary run instructions directly into the task prompt; do not assume it will read the attached skill file.

Very important: a ChatGPT Scheduled task cannot call this private AUREON API unless a supported connected app/tool is configured for that task. Never paste the bearer token into the task prompt. Until the connector exists, the safe result is DATA CONNECTION NOT READY — WAIT, not a fabricated live scan.

## Exact 08:00 PKT automation

08:00 PKT is 03:00 UTC. A Free ChatGPT task cannot guarantee exact 08:00 timing; it uses a flexible morning window. To guarantee collection at 03:00 UTC, use a separate Cloudflare Cron after infrastructure validation. That Cron can collect market data, but it does not run your ChatGPT subscription or invoke a Skill by itself.

For automatic AI analysis at 08:00, a separate orchestrator must:
1. Trigger at 03:00 UTC.
2. Fetch and validate market data.
3. Call an approved OpenAI or Anthropic model API with the Skill instructions and data packet.
4. Store the report and journal state.
5. Notify you through an approved notification service.

That model API usage is separate from a ChatGPT or Claude subscription and may incur separate charges. Keep scheduled scans disabled until the API, simulator, data budget, alerting and recovery tests pass.

## Claude scheduling

Uploading a Claude Skill does not create a schedule. Use a supported Claude/Cowork scheduling feature if available in your account, or an external orchestrator that calls a model API. Do not assume the skill ZIP creates recurring runs.

## Security

This repository is public. It contains general instructions and source code only. Never place API tokens, exchange secrets, Cloudflare secrets, private account data, or private trade logs in the Skill ZIP or public GitHub. Keep the AUREON application token in a server-side secret store. Exchange endpoints remain public GET only.

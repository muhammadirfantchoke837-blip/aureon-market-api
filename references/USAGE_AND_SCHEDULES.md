# AUREON setup and cross-platform usage

## What you connect
AUREON has two parts:
1. SKILL.md: the analyst playbook. Upload/reuse it in compatible ChatGPT and Claude accounts.
2. AUREON remote MCP connector: tools that fetch live Bybit/Binance public market data and read/write the paper decision journal.

After deployment the endpoint is:
https://aureon-market-api.<your-workers-subdomain>.workers.dev/mcp

It accepts Authorization: Bearer <AUREON_API_TOKEN> or x-api-key: <AUREON_API_TOKEN>. The same random app token is stored as a Cloudflare Worker secret and in the AI connector's private request-header settings. Never put it in SKILL.md, prompts, GitHub, browser code, screenshots or a normal chat.

## Claude web, desktop and mobile
Remote MCP custom connectors are available on Claude Free, Pro, Max, Ultra, Team and Enterprise. They can be used across Claude web, Desktop, Cowork and mobile once connected. Mobile custom-connector installation is currently beta; web/Desktop are the primary setup route.
Official sources:
- https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
- https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities

Setup:
1. Upload the AUREON Skill ZIP and enable it in Claude Customize / Skills.
2. Open Customize > Connectors > Add custom connector.
3. Name it: AUREON Market Desk.
4. Enter the deployed remote /mcp URL above.
5. Choose No sign in if using a fixed request header.
6. Add Request header: x-api-key. Paste the AUREON token into the secure connector setting only.
7. Save and Connect.
8. In a chat, enable AUREON from the + menu > Connectors and type RUN AUREON.

If the mobile app does not offer the custom connector creation flow, connect through Claude web/Desktop first. Connected remote connectors should then be available on mobile; mobile setup is still beta and app-version dependent.

## ChatGPT
Current OpenAI documentation says custom MCP server connections/full MCP support are available for ChatGPT Business and Enterprise/Edu customers on ChatGPT web. Your current Free plan is not eligible for direct custom MCP based on that documented availability. The docs do not promise custom MCP setup on ChatGPT mobile or desktop.
Official source:
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

For an eligible Business / Enterprise / Edu workspace on web:
1. Open Plugins > + > Add custom MCP server.
2. Name: AUREON Market Desk.
3. Enter the deployed /mcp URL.
4. Configure bearer-token authentication (the server also accepts x-api-key).
5. Review the risk warning, create as plugin, and inspect discovered tools.
6. Enable the AUREON app in a chat and type RUN AUREON.

For ChatGPT Free, do not assume the app can connect to private MCP. The fallback is to run AUREON in Claude (which supports remote MCP connectors across clients) or export a fresh data packet/report from AUREON and attach it to ChatGPT.

## ChatGPT Free browser fallback
The deployed Worker also exposes public, read-only market data routes that require no token and cannot read/write the paper account:
- /public/v1/market/rank?limit=10
- /public/v1/market/universe
- /public/v1/market/detail?exchange=bybit&symbol=BTCUSDT
- /public/v1/market/batch-detail?exchange=bybit&symbols=BTCUSDT,ETHUSDT,SOLUSDT,BNBUSDT
- /public/v1/liquidity/heatmap-status

In ChatGPT Free, attach the Skill and ask ChatGPT to open the deployed public URLs using its web-browsing capability. This is a fallback, not a guaranteed custom MCP connector; paper-account and journal functions remain unavailable through public routes. Confirm the returned JSON's as_of and quality fields. Do not expose a public route for D1 account data or writes.

## Commands
- RUN AUREON: full supported market scan, BTC/ETH regime, candidate analysis, risk checks and report.
- CHECK AUREON DATA: connector, schema, source timestamp, freshness and missing-feed checks only.
- REVIEW AUREON: paper journal and performance review only; no new position.
- EXPORT AUREON REPORT: create a report from the latest verified data.

## What a connected RUN should do
1. Check API schema, both exchange feeds and data freshness.
2. Rank up to ten eligible USDT linear perpetuals using combined quote turnover, best top-of-book spread and venue coverage.
3. Review BTC/ETH regime first.
4. Request normalized details for the candidate coins in bounded batches on both exchanges.
5. Analyse closed 4H/1H/15M/5M candles, structure, liquidity, orderbook, executed tape, open interest and funding. Mark unavailable heatmap/liquidation/CVD history as unavailable.
6. Compare Bybit and Binance execution conditions.
7. Score setup quality out of 10, apply hard rejection gates, compute paper risk/size/leverage/margin/SL/TP1/TP2/TP3/trailing policy.
8. Return ENTER, WAIT or NO TRADE. Journal decisions only. A journal row is not an order fill.

## Scheduling
A Skill does not schedule itself. Use the host assistant's scheduler, which runs the Skill and its connected MCP tools.

**Claude Cowork (best fit for one-click daily AUREON):**
- Recurring scheduled tasks are available on paid Claude plans (Pro, Max, Ultra, Team and Enterprise) in Cowork/new Claude experience. Cowork is available on Desktop for paid plans; web/mobile availability depends on plan/rollout.
- Scheduled tasks can use connected tools and Skills, run remotely, and be reviewed from Scheduled across surfaces. Connect AUREON first, upload/enable the Skill, then create a Cowork scheduled task using the prompt in docs/SCHEDULE_TASK_PROMPT.md.
- Set cadence to daily and select the strongest available reasoning model / effort setting. Set tool approval so AUREON's paper journal tool is allowed; if set to Always Ask, the scheduled task may pause for your approval.
- Schedule 08:00 Asia/Karachi where the UI allows. Confirm the schedule time-zone display. This is consumer subscription usage, not Anthropic API billing.
- Free Claude users can connect the remote MCP connector and run manually, but Cowork scheduled task availability requires a paid plan.

**ChatGPT:**
- Your current Free plan can create a recurring task no more than once per day, but uses flexible time windows rather than guaranteed exact 08:00 PKT.
- Custom MCP servers are currently supported for Business and Enterprise/Edu on ChatGPT web; ChatGPT custom MCP connection is not available on mobile, and not documented for Free. Use public read-only AUREON market-data routes through ChatGPT browsing on Free; private paper-account/journal tools require Claude MCP or an eligible ChatGPT workspace.
- Create a ChatGPT task from Scheduled > New task; paste docs/SCHEDULE_TASK_PROMPT.md. Create from mobile if you want mobile push notifications. The task still cannot use private MCP on Free.

Exact 08:00 PKT = 03:00 UTC. Cloudflare Cron is optional for independent data collection, not the recommended way to run the AI analysis when Claude Cowork scheduled tasks are available. A separate model API orchestrator is only needed if you want independent server-side scheduling/notifications outside ChatGPT/Claude subscriptions. That API usage is separately billed.

## Current activation status
The repository contains Worker and MCP source. No AUREON Worker, D1, token, connected AI account, scheduled model orchestrator or paper simulator is confirmed active yet. Historical heatmaps and verified liquidation data are still unavailable. Do not claim a full trade desk until deployment and all missing capabilities are implemented and tested.


## Current MCP protocol
AUREON supports the stateless 2026-07-28 Streamable HTTP lifecycle (server/discover, per-request protocol/client metadata, required mirrored MCP request headers) and retains a compatibility path for legacy 2025 initialize clients. The modern discovery result exposes only supported modern protocol versions and includes the required cache hints. See the official MCP Streamable HTTP and changelog documents: https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/transports/streamable-http.mdx and https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/changelog.mdx.

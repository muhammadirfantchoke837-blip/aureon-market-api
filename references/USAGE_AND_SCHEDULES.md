# AUREON cross-platform setup and scheduling

## The two things you connect
1. Upload/enable the portable AUREON Skill ZIP.
2. Add the AUREON Market Desk remote MCP connector.

After deployment the MCP URL will be:
https://aureon-market-api.<your-workers-subdomain>.workers.dev/mcp

Configure the secret as a private connector request header. Recommended header: x-api-key. Do not paste the token into a chat, Skill, scheduled prompt, GitHub file, or browser source.

## Claude web, Desktop and mobile
Claude remote MCP connectors can be used across web, Desktop, Cowork and mobile once connected. Custom connector creation on mobile is beta; set it up on Claude web/Desktop first if the mobile app does not expose the control. Add the connector using the remote URL above and a fixed x-api-key request header. Upload and enable the AUREON Skill ZIP in Customize > Skills.

Official connector docs:
- https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
- https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities

## Claude Cowork daily scheduling — recommended
Recurring Cowork scheduled tasks are available on paid Claude plans (Pro, Max, Ultra, Team and Enterprise). Cowork is available on Desktop on paid plans; web/mobile availability depends on plan and rollout. Scheduled tasks can use connected tools and Skills and run remotely. The Skill does not schedule itself.

1. Connect and test AUREON in Claude first: make sure the Skill is enabled and MCP tools appear.
2. Open Claude Cowork and choose Scheduled in the left sidebar, or type /schedule in a Cowork task.
3. Create a scheduled task named AUREON Daily Intraday Desk.
4. Paste docs/COWORK_SCHEDULE_TASK_PROMPT.md.
5. Set cadence to Daily at 08:00 and timezone Asia/Karachi if the UI provides a timezone selector. Otherwise verify the displayed local timezone before saving.
6. Choose the strongest available model/reasoning effort in the task settings. The Skill requests the strongest setting but cannot override your selected model.
7. Allow the AUREON market-data tools to run unattended. If the paper decision journal tool is set to Always Ask, the task may pause; allow only this paper-journal write if you want decision records saved automatically. It never places exchange orders.
8. Save, then use Run now once to test. Review the first report and check Scheduled for future runs.

Claude current official scheduling documentation:
- https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-claude-cowork
- https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile

## ChatGPT web, desktop and mobile
Current official OpenAI docs list custom remote MCP server setup for Business and Enterprise/Edu on ChatGPT web. They do not promise custom MCP setup on Free/mobile/desktop. On eligible workspace web accounts, add AUREON as a custom MCP server using the same URL and bearer or x-api-key authentication.
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

For ChatGPT Free, use the Skill and public GET-only market-data routes through the assistant's web-browsing capability. That fallback cannot access the paper account or write its journal. A ChatGPT Scheduled task can run once daily on Free but uses a flexible window, not guaranteed 08:00 PKT; do not assume it can call private MCP. Create tasks from mobile if you want mobile push notifications.

## ChatGPT Free daily task prompt
Use docs/SCHEDULE_TASK_PROMPT.md. It asks for the public data-only endpoints and must say WAIT / DATA CONNECTION NOT READY if web browsing cannot retrieve fresh JSON. It cannot update the protected journal.

## Commands
- RUN AUREON: full supported run now.
- CHECK AUREON DATA: verify API/connector, source quality and missing data only.
- REVIEW AUREON: review the journal and risk performance; no new trade proposal.
- EXPORT AUREON REPORT: format a report from the latest verified packet.

## What the system can currently do
The Worker source provides a top-ten liquidity shortlist, normalized market detail, MCP tools, public market-data fallback routes and a one-account D1 schema. Current MCP supports stateless 2026-07-28 plus older initialize clients. The public endpoint never returns private account or journal data.

## Still gated / not yet active
No Worker/D1 has been deployed or verified; no application token or AI connector is configured; realistic paper order execution and five-minute position monitoring are disabled; historical heatmaps and a verified liquidation source are not implemented. A trade proposal may be calculated, but it must be labelled NOT EXECUTED until the paper simulator confirms an actual fill. No live exchange orders are supported.

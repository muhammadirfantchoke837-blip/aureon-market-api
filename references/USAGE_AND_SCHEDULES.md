# AUREON setup and cross-platform usage

## What you connect
AUREON has two parts:
1. SKILL.md: the analyst playbook. Upload/reuse it in ChatGPT and Claude accounts.
2. AUREON remote MCP connector: retrieves Bybit/Binance public market data.

After deployment the MCP URL is:
https://aureon-market-api.<your-workers-subdomain>.workers.dev/mcp

### Default connector is public and read-only
No API token is needed to add the market-data connector. The unauthenticated MCP tool list contains only health, top-ten liquidity ranking, market details and heatmap-status tools. It cannot access D1 account data or write decisions.

The protected paper-account/journal REST endpoints remain token-gated. They are not exposed through the default connector. A future OAuth-secured private connector can be added if private journal access inside Claude/ChatGPT is required; do not put a static token in a conversation or public Skill.

## Claude web, Desktop and mobile
Remote MCP connectors are available on Claude Free, Pro, Max, Team and Enterprise. Free users can connect one custom connector. Claude connects to remote MCP servers from Anthropic's cloud across web, Desktop, Cowork and mobile. <Cite sources in final answer.>
Official source:
- https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp

Setup:
1. Upload the AUREON Skill ZIP and enable it in Customize > Skills.
2. Open Customize > Connectors > Add custom connector.
3. Name: AUREON Market Desk.
4. Enter the deployed /mcp URL.
5. No authentication is required for the public market-data tool set.
6. Save and connect.
7. In a conversation, enable AUREON from the + menu > Connectors and type RUN AUREON.

## Claude Cowork daily scheduling — recommended
Claude Cowork recurring scheduled tasks are available on paid Pro, Max, Team and Enterprise plans. They can use connected tools and Skills, run remotely, and be reviewed on supported surfaces. Cowork on web/mobile is in rollout/beta; verify it is enabled on your account. <Cite sources in final answer.>
Official sources:
- https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-claude-cowork
- https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile

Setup:
1. First connect AUREON in Claude and verify market tools appear.
2. Enable the AUREON Skill.
3. Open Cowork and choose Scheduled > New task > Set up manually (or type /schedule).
4. Name: AUREON Daily Intraday Desk.
5. Paste docs/COWORK_SCHEDULE_TASK_PROMPT.md.
6. Set daily cadence and 08:00 Asia/Karachi if the UI provides a timezone selector; verify the displayed timezone.
7. Choose the strongest model/reasoning effort offered by the scheduler. The Skill cannot change your selected model.
8. Save, then use the task's Run on demand option once to test. Review results under Scheduled.

## ChatGPT web, desktop and mobile
Current OpenAI documentation lists custom MCP server setup for Business and Enterprise/Edu on ChatGPT web. It does not document custom MCP setup for Free or promise mobile/desktop parity.
Official source:
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

For eligible Business/Enterprise/Edu web accounts, add the custom MCP server with the deployed /mcp URL. No authentication is needed for the public market-data tools.

For ChatGPT Free, use the Skill and public GET-only market-data endpoints through web browsing. This does not access the private paper account/journal.

## ChatGPT Free scheduled task
Free can schedule a recurring task no more than once per day, with flexible windows rather than guaranteed exact 08:00 PKT. Use docs/SCHEDULE_TASK_PROMPT.md. It retrieves the public market packet if browsing succeeds. It cannot access private account/journal state.

## Commands
- RUN AUREON: full supported analysis now.
- CHECK AUREON DATA: source/quality check only.
- REVIEW AUREON: review journal only if a private authenticated route is separately configured.
- EXPORT AUREON REPORT: format the latest verified market packet.

## What a run currently does
1. Check API and both exchange feeds.
2. Rank up to ten USDT perpetuals by quote turnover/spread/venue coverage.
3. Review BTC/ETH regime.
4. Fetch normalized candidate details on both venues.
5. Analyse 4H/1H/15M/5M structure, SMC/ICT, order-book snapshot, returned-window tape delta, OI and funding.
6. Compare venue execution conditions.
7. Score candidates, apply risk gates and construct one best proposal or WAIT.
8. Return ENTER PROPOSAL — NOT EXECUTED, WAIT or NO TRADE. The realistic simulator is disabled; never claim a fill/open position.

## Still not active
No AUREON Worker or D1 has been deployed yet; no connector is connected to a deployed instance; paper execution and five-minute monitoring are disabled; historical heatmap and verified liquidations are unavailable. No live exchange orders exist.

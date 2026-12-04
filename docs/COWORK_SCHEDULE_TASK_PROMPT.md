Use the enabled AUREON Intraday Analyst Skill and the connected "AUREON Market Desk" MCP connector. This is the daily run for one 100 USDT paper portfolio.

Start by checking AUREON health and data quality. Then rank up to ten active Bybit/Binance USDT linear perpetuals. Assess BTCUSDT and ETHUSDT first, then inspect normalized candidate details on BOTH exchanges. Use batches of no more than four symbols per venue and respect tool/request budgets. Evaluate 4H/1H/15M/5M, liquidity-sweep reversal and trend-continuation separately, SMC/ICT structure, order-book depth, executed tape, returned-window taker delta, OI, funding, volatility and venue execution quality.

Score each candidate out of 10 with evidence. Choose the best qualified opportunity or WAIT/NO TRADE. Produce the full plan: preferred venue, LONG/SHORT, entry trigger, structural stop, TP1/TP2/TP3, trailing rule, dynamic risk, quantity, notional, leverage, estimated margin, liquidation buffer, fees/slippage/funding assumptions, expiry and strongest counter-thesis.

Risk governance: one portfolio only; current equity from D1 is authoritative. Launch risk cap is 1%, higher 2%–10% risk tiers require the empirical unlock rules in the Skill, daily loss cap begins at 2% and can only be reduced intraday, maximum one open position, no averaging down, never widen the stop. A high score alone never unlocks higher risk.

Read the paper account and any existing open position. Record the final ENTER/WAIT/NO_TRADE decision once using aureon_log_paper_decision with a concise evidence summary. This tool only writes a decision record; it does not create a paper order or position. The realistic simulator and five-minute position manager are not yet enabled. Therefore any qualifying signal must be labelled ENTER PROPOSAL — NOT EXECUTED, never PAPER POSITION OPEN or FILLED.

Mark missing historical heatmap, cumulative CVD/footprint or verified liquidation feed UNAVAILABLE. If an API feed is blocked, stale or inconsistent, explain exactly which candidate/analysis is blocked. Never invent live prices or fill data.

Use the strongest available model and reasoning effort selected in this scheduled task. Do not claim to change the user's model setting.

Return the full AUREON daily report with PKT and UTC timestamps, source quality, BTC/ETH regime, top ten, score explanations, one best trade plan or WAIT, account status, journal and learning review.
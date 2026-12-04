# AUREON Daily Intraday Report

## 1. Run integrity
- Run date/time (PKT):
- Run date/time (UTC):
- API / schema / skill / strategy version:
- Bybit reachable? Source timestamps:
- Binance reachable? Source timestamps:
- Full-universe scan completed? YES / NO
- Data quality: OK / DEGRADED / STALE / UNAVAILABLE
- Missing/late fields:
- Report status: COMPLETE / PARTIAL / BLOCKED

## 2. Global market
- BTCUSDT: 4H / 1H / 15M / 5M trend, structure, volatility and liquidity:
- ETHUSDT: 4H / 1H / 15M / 5M trend, structure, volatility and liquidity:
- Market regime: TREND_UP / TREND_DOWN / RANGE / HIGH_VOLATILITY / CHOPPY / UNCERTAIN
- Breadth, correlation, news/event risk:
- Overall stance and reason:

## 3. Top-ten scan
Only populate if the full eligible universe was scanned with reliable all-market data.

| Rank | Symbol | Available venues | Bias | Setup | Score /10 | Data quality | Decision |
|---:|---|---|---|---|---:|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |
| 5 | | | | | | | |
| 6 | | | | | | | |
| 7 | | | | | | | |
| 8 | | | | | | | |
| 9 | | | | | | | |
| 10 | | | | | | | |

State why fewer than ten are shown. A ranked candidate is not an active signal.

## 4. Best qualified plan (maximum one open paper position)
If none qualifies: NO QUALIFIED TRADE — WAIT.

- Symbol / LONG or SHORT / entry model:
- Preferred venue and Bybit-vs-Binance comparison:
- Score and component evidence:
- Entry zone:
- Closed 5M trigger and status:
- Structural stop and invalidation:
- TP1 price / close percentage:
- TP2 price / close percentage:
- TP3 price / close percentage:
- Trailing-stop activation and rule:
- Expiry and cancel condition:
- Risk tier unlocked / risk % / maximum USDT loss:
- Quantity after precision rounding / notional:
- Leverage / initial margin / maintenance margin:
- Estimated liquidation level and buffer:
- Fees / slippage / funding assumptions:
- Net reward/risk:
- Counter-thesis and failure conditions:
- Simulator status: ENABLED / DISABLED
- Paper fill status: FILLED / PARTIAL / NOT FILLED / NOT SIMULATED

## 5. Existing paper position
- Symbol / venue / direction:
- Entry / mark:
- Remaining quantity:
- Initial SL / active trailing SL:
- Targets and completed partials:
- Gross and net unrealised P&L:
- Fees / funding / slippage:
- Management action:
- Next monitor time:

## 6. Single paper account
| Metric | Value |
|---|---:|
| Starting equity | 100.00 USDT |
| Current equity | |
| Realised P&L | |
| Unrealised P&L | |
| Fees paid | |
| Funding net | |
| Today's net P&L | |
| Current drawdown | |
| Risk tier unlocked | |
| Risk used / remaining daily loss budget | |
| Consecutive losses | |
| Open positions | 0 or 1 |

## 7. Learning review
- Decisions and outcomes since last report:
- Errors / missed or false entries:
- Results by setup, score, regime and exchange:
- Proposed improvement:
- Evidence required before adopting:
- Active strategy/risk-policy version:

## 8. Final decision
# ENTER / WAIT / NO TRADE

Reason:
Next re-evaluation trigger:
Source timestamps / snapshot IDs:

Never claim an actual paper fill when the simulator is disabled. Never claim a full scan when no full-universe scanner ran.

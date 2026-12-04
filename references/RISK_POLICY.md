# AUREON risk governance reference

One paper account: 100 USDT initial equity. Risk is the maximum estimated loss including stop loss, fees, slippage and funding allowance; it is not margin or notional.

## Unlock progression
- Start: cap 1% of current equity per trade.
- 2%–3%: 250 completed paper trades, at least 60 days, net positive expectancy after costs, profit factor >=1.30, positive walk-forward/out-of-sample results, max drawdown <=8%, multiple regimes represented.
- 4%–5%: 500 trades, at least 90 days, profit factor >=1.40, multiple regimes and setup types, stable walk-forward results, passed stress tests, max drawdown <=10%.
- 6%–10%: experimental paper-only; 1,000 trades, at least 180 days, profit factor >=1.50, positive out-of-sample results in at least three regimes, fee/slippage stress tests, max drawdown <=12%, explicit versioned risk-policy approval.

These are governance gates, not guarantees. A score or one winning streak cannot unlock a higher tier. Market conditions can reduce risk at once. If there is not enough evidence, keep the lower tier.

Initial daily loss budget: 2% of start-of-day equity. Reduce it when volatility/liquidity/market quality deteriorate; do not increase it intraday. Pause after two consecutive full-risk losses or the daily loss limit. Research-only absolute daily ceiling: 10%, never a target. Include realised/unrealised P&L, fees and funding. One open position maximum. No averaging down or stop widening.

Use isolated margin. Choose quantity from risk and structural stop first, then select the lowest leverage that passes venue-specific maintenance-margin and liquidation-buffer checks. 2x–10x are evaluated normally; above 10x up to 20x is experimental paper-only and requires the simulator. Never interpret higher leverage as lower risk.

Net reward/risk must be at least 2:1 after costs. Targets must be based on structure/liquidity. Initial TP allocations: strong trend 20/30/50, normal trend 30/30/40, valid range-edge 50/30/20; choppy/unsafe market means WAIT. Allocations must total 100% after quantity rounding.

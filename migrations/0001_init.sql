-- AUREON: one paper portfolio only. No exchange credentials or live-order tables.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS paper_account (
  account_id TEXT PRIMARY KEY CHECK (account_id = 'main'),
  starting_equity TEXT NOT NULL DEFAULT '100',
  current_equity TEXT NOT NULL DEFAULT '100',
  realised_pnl TEXT NOT NULL DEFAULT '0',
  unrealised_pnl TEXT NOT NULL DEFAULT '0',
  fees_paid TEXT NOT NULL DEFAULT '0',
  funding_paid TEXT NOT NULL DEFAULT '0',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PAUSED')),
  strategy_version TEXT NOT NULL DEFAULT '1.0.0',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO paper_account (account_id, starting_equity, current_equity, created_at, updated_at) VALUES ('main', '100', '100', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS paper_decisions (
  decision_id TEXT PRIMARY KEY,
  decision TEXT NOT NULL CHECK (decision IN ('ENTER','WAIT','NO_TRADE')),
  summary TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_paper_decisions_created ON paper_decisions(created_at DESC);

CREATE TABLE IF NOT EXISTS paper_positions (
  position_id TEXT PRIMARY KEY,
  symbol TEXT NOT NULL,
  exchange TEXT NOT NULL CHECK (exchange IN ('bybit','binance')),
  direction TEXT NOT NULL CHECK (direction IN ('LONG','SHORT')),
  status TEXT NOT NULL CHECK (status IN ('OPEN','CLOSED','CANCELLED')),
  entry_price TEXT NOT NULL,
  quantity TEXT NOT NULL,
  remaining_quantity TEXT NOT NULL,
  stop_price TEXT NOT NULL,
  tp1_price TEXT,
  tp2_price TEXT,
  tp3_price TEXT,
  leverage TEXT NOT NULL,
  margin_usdt TEXT NOT NULL,
  risk_usdt TEXT NOT NULL,
  opened_at TEXT NOT NULL,
  closed_at TEXT,
  last_mark_price TEXT,
  last_monitor_at TEXT,
  strategy_version TEXT NOT NULL,
  risk_policy_version TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_position ON paper_positions(status) WHERE status = 'OPEN';

CREATE TABLE IF NOT EXISTS paper_fills (
  fill_id TEXT PRIMARY KEY,
  position_id TEXT NOT NULL,
  fill_type TEXT NOT NULL,
  price TEXT NOT NULL,
  quantity TEXT NOT NULL,
  fee_usdt TEXT NOT NULL DEFAULT '0',
  slippage_usdt TEXT NOT NULL DEFAULT '0',
  funding_usdt TEXT NOT NULL DEFAULT '0',
  fill_time TEXT NOT NULL,
  fill_model_version TEXT NOT NULL,
  FOREIGN KEY(position_id) REFERENCES paper_positions(position_id)
);
CREATE INDEX IF NOT EXISTS idx_paper_fills_position ON paper_fills(position_id, fill_time);

CREATE TABLE IF NOT EXISTS paper_events (
  event_id TEXT PRIMARY KEY,
  position_id TEXT,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_paper_events_created ON paper_events(created_at DESC);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  idempotency_key TEXT PRIMARY KEY,
  operation TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS strategy_versions (
  version TEXT PRIMARY KEY,
  config_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('CANDIDATE','ACTIVE','RETIRED')),
  created_at TEXT NOT NULL,
  approved_at TEXT
);

CREATE TABLE IF NOT EXISTS paper_orders (
  order_id TEXT PRIMARY KEY,
  position_id TEXT,
  symbol TEXT NOT NULL,
  exchange TEXT NOT NULL CHECK (exchange IN ('bybit','binance')),
  side TEXT NOT NULL CHECK (side IN ('BUY','SELL')),
  order_type TEXT NOT NULL CHECK (order_type IN ('MARKET','LIMIT','STOP_MARKET')),
  status TEXT NOT NULL CHECK (status IN ('NEW','PARTIALLY_FILLED','FILLED','UNFILLED','CANCELLED','REJECTED')),
  requested_quantity TEXT NOT NULL,
  filled_quantity TEXT NOT NULL DEFAULT '0',
  limit_price TEXT,
  trigger_price TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  fill_model_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(position_id) REFERENCES paper_positions(position_id)
);
CREATE INDEX IF NOT EXISTS idx_paper_orders_created ON paper_orders(created_at DESC);

CREATE TABLE IF NOT EXISTS daily_risk_state (
  trading_day_pkt TEXT PRIMARY KEY,
  starting_equity TEXT NOT NULL,
  realised_pnl TEXT NOT NULL DEFAULT '0',
  unrealised_pnl TEXT NOT NULL DEFAULT '0',
  fees_and_funding TEXT NOT NULL DEFAULT '0',
  consecutive_losses INTEGER NOT NULL DEFAULT 0,
  entries_enabled INTEGER NOT NULL DEFAULT 1 CHECK (entries_enabled IN (0,1)),
  pause_reason TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS market_snapshot_refs (
  snapshot_id TEXT PRIMARY KEY,
  exchange TEXT NOT NULL CHECK (exchange IN ('bybit','binance')),
  symbol TEXT NOT NULL,
  timeframe TEXT,
  as_of TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  storage_key TEXT,
  quality_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_snapshot_refs_symbol_asof ON market_snapshot_refs(symbol, as_of DESC);

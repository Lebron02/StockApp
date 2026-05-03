-- Bank stocks: the single entity that controls available stocks
CREATE TABLE IF NOT EXISTS bank_stocks (
    stock_name TEXT PRIMARY KEY,
    quantity   INTEGER NOT NULL DEFAULT 0
);

-- Wallet stocks: per-wallet stock holdings
CREATE TABLE IF NOT EXISTS wallet_stocks (
    wallet_id  TEXT    NOT NULL,
    stock_name TEXT    NOT NULL,
    quantity   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (wallet_id, stock_name)
);

-- Audit log: chronological record of successful buy/sell operations
CREATE TABLE IF NOT EXISTS audit_log (
    id         SERIAL       PRIMARY KEY,
    type       TEXT         NOT NULL,
    wallet_id  TEXT         NOT NULL,
    stock_name TEXT         NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Index for efficient wallet lookups
CREATE INDEX IF NOT EXISTS idx_wallet_stocks_wallet_id ON wallet_stocks (wallet_id);

-- Index for chronological log retrieval
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log (id);

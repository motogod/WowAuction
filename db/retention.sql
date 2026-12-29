-- Each source snapshot and all its periods are published in one transaction.
CREATE TABLE IF NOT EXISTS market_daily (
 market_id text NOT NULL REFERENCES markets(id), item_id bigint NOT NULL, day date NOT NULL,
 quantity bigint NOT NULL CHECK(quantity>0), value numeric NOT NULL CHECK(value>0),
 low numeric NOT NULL CHECK(low>0), high numeric NOT NULL CHECK(high>=low),
 PRIMARY KEY(market_id,item_id,day)
);
CREATE TABLE IF NOT EXISTS market_rollups (
 snapshot_id bigint PRIMARY KEY REFERENCES snapshots(id),
 periods bigint NOT NULL, units numeric NOT NULL, amount numeric NOT NULL,
 rolled_at timestamptz NOT NULL DEFAULT now(), cleared_at timestamptz, expired_at timestamptz
);

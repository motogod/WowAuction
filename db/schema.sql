CREATE TABLE IF NOT EXISTS markets (id text PRIMARY KEY, label text NOT NULL, faction text NOT NULL CHECK (faction IN ('alliance','horde','neutral')));
CREATE TABLE IF NOT EXISTS snapshots (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, market_id text NOT NULL REFERENCES markets(id), captured_at timestamptz NOT NULL, listings jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS snapshots_latest ON snapshots(market_id, captured_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS items (id bigint PRIMARY KEY, name text NOT NULL, english text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '未分類');
ALTER TABLE snapshots ADD COLUMN IF NOT EXISTS source_updated_at timestamptz;
ALTER TABLE items ADD COLUMN IF NOT EXISTS icon text;
ALTER TABLE items ADD COLUMN IF NOT EXISTS checked_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE items ADD COLUMN IF NOT EXISTS name_source text NOT NULL DEFAULT 'forever';

ALTER TABLE snapshots ADD COLUMN IF NOT EXISTS source_times jsonb;
ALTER TABLE snapshots ADD COLUMN IF NOT EXISTS snapshot_key text;
CREATE UNIQUE INDEX IF NOT EXISTS snapshot_dedup ON snapshots(market_id,snapshot_key) WHERE snapshot_key IS NOT NULL;
CREATE TABLE IF NOT EXISTS inferred_trades (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 market_id text NOT NULL REFERENCES markets(id), item_id bigint NOT NULL,
 previous_snapshot_id bigint NOT NULL REFERENCES snapshots(id), snapshot_id bigint NOT NULL REFERENCES snapshots(id),
 auction_id text NOT NULL, auction_type text NOT NULL,
 window_start timestamptz NOT NULL, window_end timestamptz NOT NULL,
 quantity bigint NOT NULL CHECK(quantity>0), unit_price numeric NOT NULL CHECK(unit_price>0),
 evidence text NOT NULL, variant_key text NOT NULL, algorithm text NOT NULL,
 UNIQUE(snapshot_id,auction_id)
);
CREATE TABLE IF NOT EXISTS inferred_trade_periods (
 market_id text NOT NULL REFERENCES markets(id),item_id bigint NOT NULL,snapshot_id bigint NOT NULL REFERENCES snapshots(id),
 auction_type text NOT NULL,window_start timestamptz NOT NULL,window_end timestamptz NOT NULL,
 quantity bigint NOT NULL,value numeric NOT NULL,avg_unit_price numeric NOT NULL,
 min_unit_price numeric NOT NULL,max_unit_price numeric NOT NULL,quantity_decrease_units bigint NOT NULL,
 algorithm text NOT NULL,PRIMARY KEY(snapshot_id,item_id,auction_type)
);
CREATE INDEX IF NOT EXISTS inferred_period_history ON inferred_trade_periods(market_id,item_id,window_end DESC);

ALTER TABLE items ADD COLUMN IF NOT EXISTS quality text;
ALTER TABLE items ADD COLUMN IF NOT EXISTS quality_checked_at timestamptz;

ALTER TABLE items ADD COLUMN IF NOT EXISTS classification jsonb;
ALTER TABLE items ADD COLUMN IF NOT EXISTS classification_checked_at timestamptz;

-- Synthetic chart fixtures are physically isolated from real inferred trades.
CREATE TABLE IF NOT EXISTS demo_price_series (
 dataset text NOT NULL, market_id text NOT NULL REFERENCES markets(id), item_id bigint NOT NULL REFERENCES items(id),
 is_synthetic boolean NOT NULL DEFAULT true CHECK(is_synthetic),
 start_at timestamptz NOT NULL, end_exclusive timestamptz NOT NULL, generated_at timestamptz NOT NULL DEFAULT now(),
 reference_price numeric NOT NULL CHECK(reference_price>0), points jsonb NOT NULL,
 PRIMARY KEY(dataset,market_id,item_id)
);

CREATE TABLE IF NOT EXISTS market_item_catalog (
 market_id text NOT NULL REFERENCES markets(id), item_id bigint NOT NULL,
 item jsonb NOT NULL, last_seen_at timestamptz NOT NULL,
 PRIMARY KEY(market_id,item_id)
);
-- Recover the market-specific catalog from stored snapshots; safe to rerun.
INSERT INTO market_item_catalog(market_id,item_id,item,last_seen_at)
 SELECT DISTINCT ON (s.market_id,(l->>'itemId')::bigint) s.market_id,(l->>'itemId')::bigint,l,s.captured_at
 FROM snapshots s CROSS JOIN LATERAL jsonb_array_elements(s.listings) l
 ORDER BY s.market_id,(l->>'itemId')::bigint,s.captured_at DESC,s.id DESC
ON CONFLICT(market_id,item_id) DO UPDATE SET item=excluded.item,last_seen_at=excluded.last_seen_at
 WHERE market_item_catalog.last_seen_at<excluded.last_seen_at;

CREATE TABLE IF NOT EXISTS acquisition_datasets (
 id text PRIMARY KEY, source_name text NOT NULL, source_url text NOT NULL,
 source_revision text NOT NULL, game_version text NOT NULL, map_build text NOT NULL,
 imported_at timestamptz NOT NULL, checksum text NOT NULL, stats jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS item_acquisition_sources (
 dataset_id text NOT NULL REFERENCES acquisition_datasets(id), item_id bigint NOT NULL,
 payload jsonb NOT NULL, PRIMARY KEY(dataset_id,item_id)
);

CREATE TABLE IF NOT EXISTS successful_searches (
 search_day date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Taipei')::date,
 term text NOT NULL CHECK(char_length(term) BETWEEN 1 AND 60),
 browser_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(search_day,term,browser_id)
);
CREATE INDEX IF NOT EXISTS successful_searches_recent ON successful_searches(search_day,term);

ALTER TABLE items ADD COLUMN IF NOT EXISTS localized jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Anonymous browser credentials are stored only as SHA-256 digests.
CREATE TABLE IF NOT EXISTS anonymous_alert_users (
 token_hash text PRIMARY KEY,
 items jsonb NOT NULL DEFAULT '[]'::jsonb,
 runtime jsonb NOT NULL DEFAULT '{"version":1,"states":{},"notices":[]}'::jsonb,
 checked_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);

-- Older installations kept 100 notices. Preserve latches and all other runtime fields.
UPDATE anonymous_alert_users u
SET runtime=jsonb_set(u.runtime,'{notices}',(
 SELECT coalesce(jsonb_agg(n.notice ORDER BY n.position),'[]'::jsonb)
 FROM jsonb_array_elements(u.runtime->'notices') WITH ORDINALITY AS n(notice,position)
 WHERE n.position<=3
))
WHERE jsonb_typeof(u.runtime->'notices')='array' AND jsonb_array_length(u.runtime->'notices')>3;

-- OAuth state is short lived, single use and tied to the initiating browser.
CREATE TABLE IF NOT EXISTS discord_oauth_states (
 state_hash text PRIMARY KEY,
 token_hash text NOT NULL REFERENCES anonymous_alert_users(token_hash) ON DELETE CASCADE,
 locale text NOT NULL,
 return_path text NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS discord_bindings (
 token_hash text PRIMARY KEY REFERENCES anonymous_alert_users(token_hash) ON DELETE CASCADE,
 discord_user_id text NOT NULL,
 display_name text NOT NULL,
 channel_id text NOT NULL,
 locale text NOT NULL,
 revision text NOT NULL,
 enabled boolean NOT NULL DEFAULT true,
 last_error text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS discord_deliveries (
 id text PRIMARY KEY,
 token_hash text NOT NULL REFERENCES discord_bindings(token_hash) ON DELETE CASCADE,
 binding_revision text NOT NULL,
 notice jsonb NOT NULL,
 attempts integer NOT NULL DEFAULT 0,
 available_at timestamptz NOT NULL DEFAULT now(),
 leased_until timestamptz,
 delivered_at timestamptz,
 failed boolean NOT NULL DEFAULT false,
 last_error text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS discord_deliveries_pending ON discord_deliveries(available_at) WHERE delivered_at IS NULL AND NOT failed;
CREATE TABLE IF NOT EXISTS discord_transport_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 blocked_until timestamptz NOT NULL DEFAULT now()
);
INSERT INTO discord_transport_state(singleton) VALUES(true) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS daily_visitors (
  visit_day date NOT NULL,
  visitor_hash text NOT NULL,
  PRIMARY KEY (visit_day, visitor_hash)
);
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

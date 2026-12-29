-- Run with psql -X -v ON_ERROR_STOP=1. Each generated statement commits independently.
SET lock_timeout='4s';
SET statement_timeout='5min';
SET timezone='Asia/Taipei';
SET work_mem='32MB';
DO $$ BEGIN
 IF NOT pg_try_advisory_lock(824713) THEN RAISE EXCEPTION 'Retention already running'; END IF;
END $$;

-- Snapshot IDs are immutable. Do not use a high-water mark: concurrent imports
-- can commit out of order. A ledger entry commits together with its contribution.
CREATE FUNCTION pg_temp.rollup(ids bigint[]) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
 CREATE TEMP TABLE delta ON COMMIT DROP AS
 SELECT market_id,item_id,((window_end-interval '1 millisecond') AT TIME ZONE 'Asia/Taipei')::date AS day,
        sum(quantity)::bigint AS quantity,sum(value) AS value,min(min_unit_price) AS low,max(max_unit_price) AS high
 FROM inferred_trade_periods WHERE snapshot_id=ANY(ids) GROUP BY 1,2,3;
 CREATE TEMP TABLE expected ON COMMIT DROP AS
 SELECT d.market_id,d.item_id,d.day,d.quantity+coalesce(m.quantity,0) AS quantity,
        d.value+coalesce(m.value,0) AS value,least(d.low,m.low) AS low,greatest(d.high,m.high) AS high
 FROM delta d LEFT JOIN market_daily m USING(market_id,item_id,day);
 INSERT INTO market_daily SELECT * FROM expected
 ON CONFLICT(market_id,item_id,day) DO UPDATE
 SET quantity=excluded.quantity,value=excluded.value,low=excluded.low,high=excluded.high;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF EXISTS(SELECT * FROM expected EXCEPT SELECT m.* FROM market_daily m JOIN expected e USING(market_id,item_id,day))
 THEN RAISE EXCEPTION 'Daily write mismatch'; END IF;
 INSERT INTO market_rollups(snapshot_id,periods,units,amount)
 SELECT i,count(p.item_id),coalesce(sum(p.quantity),0),coalesce(sum(p.value),0)
 FROM unnest(ids) i LEFT JOIN inferred_trade_periods p ON p.snapshot_id=i GROUP BY i;
 IF (SELECT ROW(sum(units),sum(amount)) FROM market_rollups WHERE snapshot_id=ANY(ids))
    IS DISTINCT FROM (SELECT ROW(coalesce(sum(quantity),0),coalesce(sum(value),0)) FROM delta)
 THEN RAISE EXCEPTION 'Source totals mismatch'; END IF;
 RETURN n;
END $$;

SELECT format('SELECT pg_temp.rollup(%L::bigint[])',array_agg(id))
FROM (SELECT id,(row_number() OVER (ORDER BY id)-1)/240 AS batch
 FROM snapshots s WHERE NOT EXISTS(SELECT FROM market_rollups WHERE snapshot_id=s.id)) pending
GROUP BY batch ORDER BY batch
\gexec

-- Only drop payloads. Keep metadata for deduplication, foreign keys and inactive markets.
CREATE FUNCTION pg_temp.clear_payload(ids bigint[]) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
 WITH cleared AS (
 UPDATE snapshots s SET listings='[]'::jsonb
 WHERE id=ANY(ids) AND captured_at<now()-interval '7 days'
 AND EXISTS(SELECT FROM market_rollups WHERE snapshot_id=s.id AND cleared_at IS NULL)
 AND EXISTS(SELECT FROM snapshots newer WHERE newer.market_id=s.market_id AND (newer.captured_at,newer.id)>(s.captured_at,s.id))
 RETURNING id)
 UPDATE market_rollups SET cleared_at=now() FROM cleared WHERE snapshot_id=cleared.id;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n;
END $$;

-- No deletion if raw trades and their published periods disagree.
CREATE FUNCTION pg_temp.expire(ids bigint[]) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
 IF EXISTS(
 SELECT FROM market_rollups r LEFT JOIN (
 SELECT snapshot_id,count(*) AS periods,sum(quantity) AS units,sum(value) AS amount
 FROM inferred_trade_periods WHERE snapshot_id=ANY(ids) GROUP BY snapshot_id
 ) p USING(snapshot_id) WHERE r.snapshot_id=ANY(ids) AND
 (r.periods,r.units,r.amount) IS DISTINCT FROM (coalesce(p.periods,0),coalesce(p.units,0),coalesce(p.amount,0))
 ) THEN RAISE EXCEPTION 'Ledger mismatch'; END IF;
 IF EXISTS(
 SELECT FROM (SELECT snapshot_id,market_id,item_id,auction_type,window_end,sum(quantity) q,sum(unit_price*quantity) v,
 min(unit_price) lo,max(unit_price) hi FROM inferred_trades WHERE snapshot_id=ANY(ids) GROUP BY 1,2,3,4,5) t
 FULL JOIN (SELECT * FROM inferred_trade_periods WHERE snapshot_id=ANY(ids)) p
 USING(snapshot_id,market_id,item_id,auction_type,window_end)
 WHERE (q,v,lo,hi) IS DISTINCT FROM (p.quantity,p.value,p.min_unit_price,p.max_unit_price)
 ) THEN RAISE EXCEPTION 'Trade mismatch'; END IF;
 IF EXISTS(SELECT FROM inferred_trade_periods WHERE snapshot_id=ANY(ids) AND window_end>=now()-interval '30 days')
 THEN RAISE EXCEPTION 'Recent period'; END IF;
 IF EXISTS(
  SELECT FROM (
   SELECT market_id,item_id,((window_end-interval '1 millisecond') AT TIME ZONE 'Asia/Taipei')::date AS day,
          sum(quantity) q,sum(value) v,min(min_unit_price) lo,max(max_unit_price) hi
   FROM inferred_trade_periods WHERE snapshot_id=ANY(ids) GROUP BY 1,2,3
  ) part LEFT JOIN market_daily m USING(market_id,item_id,day)
  WHERE m.quantity IS NULL OR m.quantity<part.q OR m.value<part.v OR m.low>part.lo OR m.high<part.hi
 ) THEN RAISE EXCEPTION 'Daily archive missing or incomplete'; END IF;
 DELETE FROM inferred_trades WHERE snapshot_id=ANY(ids) AND window_end<now()-interval '30 days';
 GET DIAGNOSTICS n=ROW_COUNT;
 DELETE FROM inferred_trade_periods WHERE snapshot_id=ANY(ids) AND window_end<now()-interval '30 days';
 UPDATE market_rollups SET expired_at=now() WHERE snapshot_id=ANY(ids);
 RETURN n;
END $$;

\if :apply
SELECT format('SELECT pg_temp.clear_payload(%L::bigint[])',array_agg(id))
FROM (SELECT id,(row_number() OVER (ORDER BY id)-1)/24 AS batch
 FROM snapshots JOIN market_rollups ON snapshot_id=id
 WHERE cleared_at IS NULL AND captured_at<now()-interval '7 days') pending
GROUP BY batch ORDER BY batch
\gexec
SELECT format('SELECT pg_temp.expire(%L::bigint[])',array_agg(id))
FROM (SELECT id,(row_number() OVER (ORDER BY id)-1)/24 AS batch
 FROM snapshots JOIN market_rollups ON snapshot_id=id
 WHERE expired_at IS NULL AND captured_at<now()-interval '30 days'
 AND NOT EXISTS(SELECT FROM inferred_trade_periods p WHERE p.snapshot_id=id AND p.window_end>=now()-interval '30 days')) pending
GROUP BY batch ORDER BY batch
\gexec
\endif
SELECT count(*) AS rolled,count(cleared_at) AS cleared,count(expired_at) AS expired FROM market_rollups;

\set ON_ERROR_STOP on
-- Execute from repo root using psql -X -f tests/market-retention.sql.
SET timezone='Asia/Taipei';
CREATE TEMP TABLE markets(id text primary key);
CREATE TEMP TABLE snapshots(id bigint primary key,market_id text,captured_at timestamptz,listings jsonb);
CREATE TEMP TABLE inferred_trade_periods(snapshot_id bigint,market_id text,item_id bigint,auction_type text,window_end timestamptz,quantity bigint,value numeric,min_unit_price numeric,max_unit_price numeric);
CREATE TEMP TABLE inferred_trades(snapshot_id bigint,market_id text,item_id bigint,auction_type text,window_end timestamptz,quantity bigint,unit_price numeric);
INSERT INTO markets VALUES ('a'),('b');
INSERT INTO snapshots SELECT id,m,now()-age*interval '1 day','[1]' FROM (VALUES (1,'a',35),(2,'a',10),(3,'a',1),(4,'b',35)) s(id,m,age);
INSERT INTO inferred_trades VALUES (1,'a',11,'item',date_trunc('day',now())-interval '34 days',2,100),(1,'a',11,'item',date_trunc('day',now())-interval '34 days',3,200),(2,'a',11,'item',now()-interval '10 days',1,5);
INSERT INTO inferred_trade_periods SELECT snapshot_id,market_id,item_id,auction_type,window_end,sum(quantity),sum(quantity*unit_price),min(unit_price),max(unit_price) FROM inferred_trades GROUP BY 1,2,3,4,5;
\set apply false
SET search_path=pg_temp;
\ir ../db/retention.sql
\ir ../jobs/market-retention.sql
-- A missing daily archive must stop expiry without losing trades.
DO $$ BEGIN
 BEGIN
  DELETE FROM market_daily WHERE day=current_date-35;
  PERFORM pg_temp.expire(ARRAY[1::bigint]);
  RAISE EXCEPTION 'Expiry should have failed';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'Daily archive missing or incomplete' THEN RAISE; END IF;
 END;
 ASSERT (SELECT count(*) FROM inferred_trades)=3;
 ASSERT (SELECT count(*) FROM snapshots WHERE listings='[1]')=4;
END $$;
\set apply true
SELECT pg_advisory_unlock(824713);
DROP FUNCTION pg_temp.rollup(bigint[]), pg_temp.expire(bigint[]), pg_temp.clear_payload(bigint[]);
\ir ../jobs/market-retention.sql
DO $$ BEGIN
 ASSERT (SELECT count(*) FROM market_daily)=2;
 ASSERT (SELECT count(*) FROM snapshots WHERE listings='[]' AND id IN(1,2))=2;
 ASSERT (SELECT count(*) FROM snapshots WHERE listings='[1]' AND id IN(3,4))=2;
 ASSERT (SELECT count(*) FROM inferred_trades)=1;
 ASSERT (SELECT count(*) FROM inferred_trade_periods)=1;
 ASSERT EXISTS(SELECT FROM market_daily WHERE quantity=5 AND value=800 AND low=100 AND high=200 AND day=current_date-35);
END $$;

SELECT pg_advisory_unlock(824713);
DROP FUNCTION pg_temp.rollup(bigint[]), pg_temp.expire(bigint[]), pg_temp.clear_payload(bigint[]);
INSERT INTO snapshots VALUES (5,'a',now(),'[1]');
INSERT INTO inferred_trade_periods VALUES(5,'a',11,'item',now()-interval '10 days',2,50,25,25);
\ir ../jobs/market-retention.sql
DO $$ BEGIN
 ASSERT (SELECT count(*) FROM market_daily)=2;
 ASSERT EXISTS(SELECT FROM market_daily WHERE quantity=3 AND value=55 AND low=5 AND high=25);
 ASSERT (SELECT count(*) FROM inferred_trades)=1;
END $$;

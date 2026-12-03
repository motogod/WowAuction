-- Read-only migration baseline. Run on source after pausing writers, then on restored target before syncing.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY;
SET LOCAL TIME ZONE 'UTC';
SELECT 'markets' AS table_name, count(*) AS row_count FROM markets
UNION ALL SELECT 'snapshots', count(*) FROM snapshots
UNION ALL SELECT 'items', count(*) FROM items
UNION ALL SELECT 'inferred_trades', count(*) FROM inferred_trades
UNION ALL SELECT 'inferred_trade_periods', count(*) FROM inferred_trade_periods
UNION ALL SELECT 'market_item_catalog', count(*) FROM market_item_catalog
UNION ALL SELECT 'demo_price_series', count(*) FROM demo_price_series
UNION ALL SELECT 'acquisition_datasets', count(*) FROM acquisition_datasets
UNION ALL SELECT 'item_acquisition_sources', count(*) FROM item_acquisition_sources
UNION ALL SELECT 'successful_searches', count(*) FROM successful_searches
ORDER BY table_name;
SELECT market_id, count(*) AS snapshots, min(captured_at) AS oldest_snapshot,
       max(captured_at) AS newest_snapshot FROM snapshots GROUP BY market_id ORDER BY market_id;
SELECT min(window_end) AS oldest_trade_period, max(window_end) AS newest_trade_period,
       count(*) AS trade_periods FROM inferred_trade_periods;
COMMIT;

-- Full-row fingerprints, independent of row order and machine collation.
-- psql \gexec is intentional: this script is executed with psql, not as a raw app query.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL DateStyle = 'ISO, YMD';
SET LOCAL extra_float_digits = 1;
SELECT format(
 'SELECT %L AS table_name, count(*) AS row_count, md5(coalesce(string_agg(row_hash, '''' ORDER BY row_hash COLLATE "C"), '''')) AS content_md5 FROM (SELECT md5(row_to_json(row_value)::text) AS row_hash FROM %I.%I row_value) rows_to_hash;',
 'digest:' || tablename, schemaname, tablename)
FROM pg_tables WHERE schemaname='public' ORDER BY tablename COLLATE "C"
\gexec
SELECT format('SELECT %L AS sequence_name, last_value, is_called FROM %I.%I;', 'sequence:' || sequencename, schemaname, sequencename)
FROM pg_sequences WHERE schemaname='public' ORDER BY sequencename COLLATE "C"
\gexec
COMMIT;

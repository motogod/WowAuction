#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Never run against a development or file-storage database.
sudo -n docker exec -i wowauction-prod-postgres-1 sh -ec '
  test "$POSTGRES_DB" = wowauction
  exec psql -X -q -v ON_ERROR_STOP=1 -v apply=true -U "$POSTGRES_USER" -d "$POSTGRES_DB"
' < jobs/market-retention.sql

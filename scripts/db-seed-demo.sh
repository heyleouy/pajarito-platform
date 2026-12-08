#!/usr/bin/env bash
# Loads the optional fictional demo marketplace (supabase/fixtures/demo.sql). Local stack only.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .env ]]; then set -a; source .env; set +a; fi
: "${SEED_DEMO_PASSWORD:?Set SEED_DEMO_PASSWORD in .env (password for every demo account)}"
DB="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:55422/postgres}"
[[ "$DB" =~ @(127\.0\.0\.1|localhost): ]] || { echo "Refusing to load demo data into a non-local database" >&2; exit 1; }
psql -q -X -v ON_ERROR_STOP=1 -v demo_password="$SEED_DEMO_PASSWORD" "$DB" -f supabase/fixtures/demo.sql
echo "Loaded demo data: 150 fictional professionals (@*.demo.test), 50 demands, 150 offers"

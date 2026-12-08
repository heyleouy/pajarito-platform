#!/usr/bin/env bash
# Removes the optional fictional demo marketplace (inverse of `pnpm db:seed:demo`). Local stack only.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .env ]]; then set -a; source .env; set +a; fi
DB="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:55422/postgres}"
[[ "$DB" =~ @(127\.0\.0\.1|localhost): ]] || { echo "Refusing to remove demo data from a non-local database" >&2; exit 1; }
psql -q -X -v ON_ERROR_STOP=1 "$DB" -f supabase/fixtures/demo-remove.sql
echo "Demo data removed. Remaining accounts: $(psql -AtX "$DB" -c 'select count(*) from auth.users')"

#!/usr/bin/env bash
# Seeds the platform super admin from .env (never from the repository). Local stack by default.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .env ]]; then set -a; source .env; set +a; fi
: "${SEED_SUPERADMIN_EMAIL:?Set SEED_SUPERADMIN_EMAIL in .env}"
: "${SEED_SUPERADMIN_PASSWORD:?Set SEED_SUPERADMIN_PASSWORD in .env}"
psql -q -v ON_ERROR_STOP=1 \
  -v admin_email="$SEED_SUPERADMIN_EMAIL" -v admin_password="$SEED_SUPERADMIN_PASSWORD" -v admin_name="${SEED_SUPERADMIN_NAME:-Super admin}" \
  "${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:55422/postgres}" -f supabase/seed.sql
echo "Seeded super admin ${SEED_SUPERADMIN_EMAIL}"

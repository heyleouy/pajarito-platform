#!/usr/bin/env bash
# Builds out/pajarito-demo.mp4: Spanish narrated product tour with background music.
# Needs: the local stack and the web app on 127.0.0.1:4400, demo data (pnpm db:seed:demo),
# ffmpeg, and macOS `say`. Pass --fresh to reload the demo data first, so every run starts
# from the same state. Only demo accounts act on camera; anything they create is demo data.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=../../..
set -a; source "$ROOT/.env"; set +a
DB="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:55422/postgres}"
[[ "$DB" =~ @(127\.0\.0\.1|localhost): ]] || { echo "Local database only" >&2; exit 1; }
curl -fsS "${E2E_BASE_URL:-http://127.0.0.1:4400}/api/health" >/dev/null || { echo "Start the web app on 127.0.0.1:4400 first" >&2; exit 1; }

if [[ "${1:-}" == "--fresh" ]]; then (cd "$ROOT" && pnpm db:unseed:demo && pnpm db:seed:demo); fi

rm -rf out/raw out/playwright out/timeline.json
python3 build.py voice

# The admin scenes need a platform admin; lend the role to the demo agent for the recording only.
A="martin.techera42@inmobiliaria-puerto-esco.demo.test"
psql -qAtX "$DB" -c "insert into public.platform_admins (user_id) select id from auth.users where email = '$A' on conflict do nothing" >/dev/null
trap 'psql -qAtX "$DB" -c "delete from public.platform_admins where user_id = (select id from auth.users where email = '"'"'$A'"'"')" >/dev/null' EXIT

(cd .. && npx playwright test -c demo-video/playwright.config.ts)
python3 build.py compose

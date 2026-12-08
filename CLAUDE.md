# CLAUDE.md

Read and follow [AGENTS.md](AGENTS.md).

Local-environment notes: local Supabase uses ports 554xx (API 55421, DB 55422, Mailpit 55424) so it can run next to other local projects. Seed via `pnpm db:seed` (psql), not the Supabase CLI seed (see D-008). `pnpm db:seed` creates only the platform super admin from `.env`. Tests use `pnpm db:reset:test`.

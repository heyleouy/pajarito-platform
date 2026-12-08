# Agent guide — pajarito-platform

## Invariants (do not break)

- **No end-client identity is ever stored.** There are no fields for it, and free text is screened for contact data (`app.contains_contact_info` in SQL; `packages/domain/src/privacy.ts` in TS). The two must stay in parity (`integration/parity.test.ts`).
- **Contacts appear only after a mutual match**, and only through `get_connection()`. Do not add another read path to `professional_contacts`.
- **All writes go through `SECURITY DEFINER` RPCs** with `search_path = ''` and `app.require_active()`. Never grant table writes to `authenticated`. Unauthorized access returns `not_found`.
- **Matching is atomic and idempotent.** Keep the `FOR UPDATE` lock and the unique `matches.proposal_id`.
- **Secrets are server-only:** no `PUBLIC_` env vars, and the browser never calls Supabase.
- **CSP:** no inline scripts. Put interactivity in `apps/web/src/scripts/*.ts`, loaded via `<script>` in components. Forms must work without JavaScript (POST → redirect with the `pj_flash` cookie).

## Where things live

- `supabase/migrations/` — schema → RLS → core functions → read functions → grants. Add a new migration; don't edit applied ones once they are deployed.
- `packages/domain/` — enums, state machine, Zod schemas, formatting, i18n (`es-UY` is the source; all locales must have identical keys).
- `apps/web/src/lib/data.ts` — the only place that calls RPCs.
- `apps/web/src/middleware.ts` — session, locale/theme, CSRF guard, CSP and security headers.
- Styling comes from `@pajarito/design-system` (sibling repo). Use its `pj-*` classes and tokens; add app-only CSS in `src/styles/app.css`.

## Workflow

- Local stack only. The test helpers refuse non-local URLs. Never point `.env` at a hosted project from a dev machine.
- Before finishing: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration && pnpm test:e2e`. Run `pnpm db:reset:test` before `pnpm test:integration`. The E2E global setup runs it for you.
- UI changes: run `pnpm test:screenshots` and look at the affected pages at 320, 390, 1280 and 1440, in both themes, in es-UY and zh-CN.
- Record decisions in `docs/DECISIONS.md` and founder questions in `docs/OPEN-QUESTIONS.md`.
- Seed data must stay synthetic: `.test` emails and `+598 0000 …` phones. `supabase/seed.sql` creates only the super admin, from `SEED_SUPERADMIN_*` in `.env`. Never commit real credentials.
- Test fixtures live in `supabase/fixtures/test.sql`. `supabase/fixtures/demo.sql` is generated: edit `scripts/gen-demo-seed.py` and regenerate it.

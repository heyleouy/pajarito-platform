# Private pilot readiness (Phase 06)

**Status: ready locally; stopped at the approval gate.** The items below need founder decisions, accounts or spending. None of them were done.

## Gate — founder approval needed

- [ ] Answer [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) Q-01…Q-06 (product rules) and Q-11 (operations).
- [ ] Approve hosting: a Supabase project in `sa-east-1`, Cloudflare Workers for the Astro server and Resend for email. See [DEPLOYMENT.md](DEPLOYMENT.md). This creates costs and accounts.
- [ ] Provide the domain, the Cloudflare account (`wrangler login`), the Supabase project (`supabase login`), the Resend API key and the sender address.
- [ ] Approve making the repositories private, or pushing to them as they are. **They are currently public; pushing publishes the code.**
- [ ] Name the pilot super admins, the pilot organizations and their org admins, and the list of 10–20 invited professionals. The platform emails each invitation. Org admins then invite their own teams.
- [ ] Approve the privacy notice and terms text for pilot participants (not written; legal input needed).

## Technical checklist once approved

- [ ] Switch `apps/web` from `@astrojs/node` to the Cloudflare adapter. Not done yet.
- [ ] Create the hosted Supabase project and apply `supabase/migrations`. Never load `supabase/fixtures/*.sql`. Create the first super admin with `pnpm db:seed` ([DEPLOYMENT.md](DEPLOYMENT.md#database)).
- [ ] Verify the sender domain in Resend.
- [ ] Set environment variables (`PAJARITO_ENV=pilot`, `APP_URL=https://…`, `RESEND_API_KEY`, `MAIL_FROM`) in the host's secret store. Never commit them.
- [ ] Configure Supabase Auth: Site URL and redirect URLs. Point custom SMTP at Resend for login codes and password resets. Upload `supabase/templates/magic_link.html`.
- [ ] Publish `@pajarito/design-system`, or check out the sibling repo in the build (D-009).
- [ ] Enable CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)). It is written but has not run on GitHub.
- [ ] Set up backups (Supabase PITR or daily dumps) and error tracking.
- [ ] Run the smoke test: [DEMO-SCRIPT.md](DEMO-SCRIPT.md) on the hosted URL with two pilot test accounts, then delete them.

## Pilot success metrics (available in /admin)

- Published demands
- Proposals per demand
- Response rate
- Acceptance rate
- Median time to first proposal and to match
- Monthly qualified connections (MQC)
- Professionals active in the last 30 days

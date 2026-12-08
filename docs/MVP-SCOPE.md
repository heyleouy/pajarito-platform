# MVP scope

The MVP proves one loop: **publish demand → discover → private proposal → controlled response → mutual acceptance → professional contact revealed**. Everything else is out of scope or deferred.

## In scope (implemented)

| Area           | Included                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Access         | Emailed invitations, login with password or emailed code, logout, password recovery, suspension                                                  |
| Profile        | Display name, category, headline, city, organization, private contact (email / phone / WhatsApp), language, appearance                           |
| Demands        | Purchase demands only. Create with review step, drafts, edit (draft/active), publish, close, archive, own history, report                        |
| Discovery      | Keyword + `REQ-####` search, filters, historical scope, date periods, sorting, pagination, desktop and tablet detail drawer, mobile filter sheet |
| Interaction    | One proposal message, one response message, mutual acceptance, decline, withdraw                                                                 |
| Connection     | Match + contact exchange, connections list, audited disclosure                                                                                   |
| Notifications  | In-app only, unread count, mark as read                                                                                                          |
| Organizations  | Roles org admin, agent, sales executive. Org admins manage their team and invitations in `/app/team`                                             |
| Administration | Organizations, invitations, users (organization, role, super admin), suspension, reports, moderation, audit log, pilot metrics                   |
| Locales        | es-UY (default), en-US, pt-BR, zh-CN                                                                                                             |
| Themes         | Dark (default reference), light, system                                                                                                          |
| Seed data      | Super admin from `.env` (`supabase/seed.sql`); fictional test fixtures and an optional generated demo (`supabase/fixtures/`)                     |

## Out of scope (not built)

From `prompts/01-MASTER-MVP.md` §12 and the design brief:

- Chat or free messaging (by design: two comments only).
- Property listings, galleries, photo or video uploads.
- Rentals (`operation_type = purchase` only; pending founder confirmation).
- Transactions, booking, contracts, e-signatures, mortgages, payments, subscriptions, billing.
- Buyer financial verification, professional verification.
- Advanced CRM, Kanban, calendar, follow-ups.
- WhatsApp API integration and email notifications. The only emails are invitations, login codes and password resets.
- AI matching, Smart Import (text-to-demand parser). The optional experimental parser was **not** built.
- Native mobile apps (plan only, see [NATIVE-MOBILE.md](NATIVE-MOBILE.md)).
- International expansion. The model keeps `country_code` and `currency`, but the UI targets Montevideo.
- Direct access for end buyers.
- Two-factor authentication (planned with Supabase MFA, D-016).

## Prompted P0 items that are not implemented

These appear in `prompts/02-PRODUCT-DESIGN.md` §10 or §17 but are not in the MVP:

| Item                                          | Status                                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Splash screen                                 | Not implemented. The landing page `/` serves as entry point                                                         |
| Connections entry point from Profile          | Not implemented. Connections are reachable from the desktop sidebar, the Home stats card and proposal/match banners |
| Skeleton loaders, switches, drawers           | CSS exists in the design system; not used by app pages (pages are server-rendered)                                  |
| Comboboxes                                    | Native `<datalist>` for neighborhoods only                                                                          |
| Dedicated proposal/connection card components | Rendered as list rows in pages, not as reusable components                                                          |

## Deferred (roadmap)

P1 / P2 / P3 items are listed in [ROADMAP.md](ROADMAP.md). Each needs explicit founder approval before work starts.

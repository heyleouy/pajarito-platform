# Demo script

A step-by-step walkthrough of the core loop with the test fixtures (`supabase/fixtures/test.sql`). All people, organizations, emails (`.test`) and phone numbers (`+598 0000 …`, not dialable) are fictional.

## Setup

1. Start the local stack: see [DEPLOYMENT.md](DEPLOYMENT.md#local-environment). Run `pnpm db:reset:test` immediately before the demo so data and relative dates are fresh. `pnpm db:reset` loads only the super admin from `.env`, so it is not enough for this script.
2. Open `http://127.0.0.1:4400`.
3. Use one browser profile (or private window) per person, so sessions do not mix.

All accounts use **the fixture password documented at the top of `supabase/fixtures/test.sql`**. Mailpit (http://127.0.0.1:55424) receives every email: invitations, login codes and password resets.

| Role                       | Account                   | Person / organization                 | Category           |
| -------------------------- | ------------------------- | ------------------------------------- | ------------------ |
| Professional A (org admin) | `martina@rambla-sur.test` | Martina Ríos, Inmobiliaria Rambla Sur | Real estate agency |
| Professional B             | `diego@costa-este.test`   | Diego Ferrer, Costa Este Desarrollos  | Developer          |
| Professional C (unrelated) | `sofia@bruma.test`        | Sofía Laborde, Bruma Propiedades      | Real estate agency |
| Admin                      | `admin@pajarito.test`     | Operación pajarito                    | Platform admin     |

The UI defaults to Spanish (es-UY). Button names below are the Spanish labels.

What the fixtures already contain: 12 organizations (11 + pilot operations), 16 accounts, 30 demands (20 active, 6 closed, 2 archived, 2 drafts), 19 proposals in every state, 4 matches, 1 open report, 1 pending invitation. Diego (B) already has an open proposal on one of Martina's seeded Parque Miramar demands, and two existing connections.

## Part 1 — A publishes a demand (≈ 2 min)

Sign in as **A**.

1. On **Inicio** (Home), point out pending actions, workspace counters and the marketplace pulse.
2. Click **Publicar un pedido** in the sidebar (**Publicar** in the mobile bottom bar) to open `/app/demands/new`.
3. Fill in:
   - Property type: **Apartamento**
   - Neighborhood: **Parque Miramar** (suggested list); city stays Montevideo
   - Maximum budget: **300000** (USD)
   - Bedrooms: **2**
   - Purpose: **Residencia**
4. Privacy check: type `Cliente: llamar al 099 123 456` in requirements. A live warning appears. Click **Revisar pedido**: the server rejects it and marks the field.
5. Replace it with `Preferentemente con terraza y buena luz natural.` and click **Revisar pedido**.
6. On the review screen, show that the card reads "Cliente confidencial" and that the publisher appears only by category.
7. Click **Publicar pedido**. Note the reference (for example `REQ-1031` after a fresh reset; read it from the page).

## Part 2 — B discovers and proposes (≈ 2 min)

Sign in as **B**.

1. Open **Explorar** (`/app/discover`).
2. Search `Parque Miramar`, or apply filters: neighborhood Parque Miramar, type Apartamento, 2 bedrooms, Residencia, max 300000, period **Últimas 24 horas**.
3. Show the result count, active filter chips and sorting. At ≥ 768 px, clicking a card opens the detail drawer; on mobile, filters open as a bottom sheet.
4. Switch the scope tab to **Históricos** to show closed demands are searchable but marked as historical, then back to **Activos**.
5. Open A's new demand (match the reference from Part 1). Confirm that A's name and phone do not appear anywhere.
6. Write: `Tengo un apartamento de 2 dormitorios en Parque Miramar, listo para entregar, con terraza.` Click **Enviar propuesta**.
7. The proposal page shows the four-step stepper at step 1 and "waiting for the other party". Return to the demand: the form is replaced by **Ver mi propuesta** (one open proposal per demand).

## Part 3 — C cannot see it (≈ 30 s)

Sign in as **C**. Paste B's proposal URL. The page returns "not found" (HTTP 404). C's **Conexiones** list does not include A or B.

## Part 4 — A responds (≈ 1 min)

As **A**:

1. The bell shows an unread count. Open **Notificaciones**, then the new-proposal notification.
2. The counterpart appears as **Desarrolladora** (category), not by name.
3. Write `Nos interesa. Coordinemos una visita cuando se habilite el contacto.` and click **Confirmar interés**.
4. The interaction now has exactly two comments. Both parties are asked to accept.

## Part 5 — Mutual acceptance and match (≈ 1 min)

1. As **B**: open the proposal, click **Aceptar conexión**, confirm in the dialog. Status: awaiting acceptance. Contacts are still hidden.
2. As **A**: open the proposal, click **Aceptar conexión**, confirm. The app redirects to the connection page with B's name, organization, WhatsApp, phone and email.
3. As **B**: open **Conexiones**; A's contact details are visible.
4. Explain: the match is a professional connection; the negotiation continues outside pajarito.

## Part 6 — Admin (≈ 2 min)

Sign in as **admin**. The **Administración** entry appears in the sidebar.

1. `/admin`: pilot metrics and Monthly Qualified Connections.
2. `/admin/audit`, filter `contact.disclosed`: the disclosures from Part 5 are logged (ids only, no contact data).
3. Open the connection URL from Part 5 as admin: "not found". Admins cannot read contacts.
4. `/admin/moderation`: the seeded open report; hide or restore a demand.
5. `/admin/users`: suspend and reactivate a non-demo account (for example `rodrigo@nd-agentes.test`). A suspended user who signs in lands on `/suspended`.
6. `/admin/organizations`: create an organization, open it and invite its org admin. The invitation email arrives in Mailpit. Only a hash of the token is stored.
7. `/admin/invitations`: all invitations, with an organization filter. Resend one and show that the old link stops working. Revoke another.

## Optional

- **Accept an invitation:** open the link from the Mailpit email. `/invite` shows the organization, role, email and expiry. Confirm the name, set a password, accept the code of conduct, and you land on `/app`. Phone and WhatsApp are added later in **Cuenta**.
- **Team:** as **A** (org admin), open `/app/team`. Change a member's role or status and invite someone into Rambla Sur. An agent such as `ana@carrasco-living.test` gets "not found" on `/app/team`.
- **Login with a code:** on `/login`, choose the email-code tab, enter an account's email and read the 6-digit code in Mailpit.
- **Themes and languages:** use the theme toggle in the top bar, or **Cuenta → Preferencias** to switch to English, Português or 简体中文.
- **Withdraw / decline:** use seeded proposals in the pending tab of `/app/proposals`.

## Reset

`pnpm db:reset:test` restores the fixtures. The E2E suite also runs it before it starts.

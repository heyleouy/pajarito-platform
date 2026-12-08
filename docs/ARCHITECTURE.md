# Architecture

## Repositories

| Repository                  | Role                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pajarito-platform`         | The product: Astro SSR web app, Supabase migrations, seed and fixtures, shared domain package                                                                    |
| `pajarito-design-system`    | Pacific tokens, CSS component library, brand asset sync, showcase. Linked into the web app as `@pajarito/design-system` (`link:../../../pajarito-design-system`) |
| `pajarito-brand-kit`        | Source of truth for brand assets (checksummed). Consumed by the design system build                                                                              |
| `pajarito-mobile`           | Empty. Future native app (plan only)                                                                                                                             |
| `pajarito-master-workspace` | Original prompts and references. Read-only                                                                                                                       |

The design system must be checked out as a sibling of `pajarito-platform`, because the web app links it by relative path. `pnpm dev` and `pnpm build` in `apps/web` build the design system first, because the app imports its `dist/`.

## Platform layout

```
pajarito-platform/
├─ apps/web/                 Astro 5, output: 'server', @astrojs/node (standalone)
│  ├─ src/middleware.ts      session → viewer → locale/theme → route guard → headers
│  ├─ src/lib/               supabase clients, RPC wrappers (data.ts), env, http, security,
│  │                         mail (HTTP mail API), invitations (invite, resend, revoke)
│  ├─ src/layouts/           Base, Public, App (shell), Admin
│  ├─ src/components/        Astro components (no framework islands)
│  ├─ src/scripts/           vanilla TS progressive enhancement
│  ├─ src/pages/             routes (see SCREEN-INVENTORY.md)
│  ├─ e2e/                   Playwright
│  └─ integration/           Vitest against the local database
├─ packages/domain/          @pajarito/domain: taxonomies, Zod contracts, state machine,
│                            privacy screening, search parsing, formatting, i18n
├─ scripts/                  env-local.sh, db-seed.sh, db-seed-demo.sh, gen-demo-seed.py
└─ supabase/                 config.toml, migrations/*.sql, seed.sql (super admin only),
                             fixtures/test.sql, fixtures/demo.sql (generated), templates/
```

## Where rules live

| Layer                              | Responsibility                                                                                                              | Trust                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| PostgreSQL (`supabase/migrations`) | **Authoritative.** Constraints, RLS, SECURITY DEFINER RPCs for every write and every cross-party read, audit, notifications | Enforces everything                 |
| `packages/domain`                  | Parses untrusted input at the boundary (Zod), mirrors enums and the state machine for rendering, formats, translates        | Advisory; the database re-validates |
| `apps/web`                         | Renders pages, gates routes, maps error codes to messages                                                                   | Never the only check                |
| Browser scripts                    | Optional enhancement (dialogs, preview pane, autosave, live privacy hints)                                                  | Untrusted                           |

Key properties of the database layer:

- Every table has RLS enabled. `anon` and `authenticated` get `SELECT` only, filtered to own rows or rows the user participates in. No table grants `INSERT`, `UPDATE` or `DELETE` to clients (`20261203000200_rls.sql`).
- Every mutation is a `SECURITY DEFINER` function with `search_path = ''`. Each calls `app.require_active()` (or `app.require_admin()`), validates input, and raises a stable error code via `app.fail()` (`20261203000300_core_functions.sql`).
- Cross-party reads (discovery, demand detail, proposal detail, connections) go through functions that return privacy-filtered JSON (`20261203000400_read_functions.sql`).
- Function execution is revoked by default and granted explicitly (`20261203000500_grants.sql`). `complete_invitation` is granted to `service_role` only.
- Unknown and unauthorized ids both raise `not_found`, so ids cannot be probed.

## Request flow

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant M as middleware.ts
    participant P as Astro page (SSR)
    participant D as @pajarito/domain
    participant S as Supabase (PostgREST + Auth)
    participant DB as PostgreSQL (RLS + RPC)

    B->>M: POST /app/demands/:id (form, intent=propose)
    M->>M: sameOrigin() check (CSRF) → 403 if cross-origin
    M->>S: auth.getUser() with session cookie
    M->>S: read own profile, admin flag, unread count (RLS)
    M->>M: resolve locale + theme, guard /app and /admin
    M->>P: next()
    P->>D: proposalInput.safeParse(form)
    alt invalid input
        P-->>B: 422 re-render with field errors
    else valid
        P->>S: rpc('submit_proposal', …) as the user
        S->>DB: SECURITY DEFINER function
        DB->>DB: require_active, lock demand, rules, insert, notify, audit
        DB-->>P: proposal id or error code
        P-->>B: 303 redirect + flash cookie (PRG)
    end
    B->>M: GET /app/proposals/:id
    M->>P: next()
    P->>S: rpc('get_proposal') → privacy-filtered JSON
    P-->>B: HTML + security headers (CSP nonce)
```

## Supabase clients

| Client                              | Key                            | Used for                                                                                                   |
| ----------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `createRequestClient` (per request) | Anon key + user session cookie | All reads and RPCs, acting as the signed-in user                                                           |
| `createServiceClient`               | Service role key               | Only in `pages/invite.astro`: create the auth user, call `complete_invitation`, delete the user on failure |

Both run on the server only. No Supabase client or key reaches the browser. The browser talks only to the Astro server (`connect-src 'self'`).

## Middleware pipeline (`src/middleware.ts`)

1. Reject non-GET/HEAD/OPTIONS requests that are not same-origin (`Origin`, then `Sec-Fetch-Site`, then `Referer`, compared to the request origin and `APP_URL`). Returns 403.
2. Create a per-request nonce and Supabase client; read the flash cookie.
3. Load the user, profile, admin flag and unread count (skipped for `/_astro`, `/api/health`).
4. Resolve locale: profile → `pj_locale` cookie → `Accept-Language` → `es-UY`. Resolve theme: profile → `pj_theme` cookie → `system`.
5. Guard `/app/**` and `/admin/**`: no user → `303 /login?next=…`; no active profile → `303 /suspended`; `/admin` without admin → `404`.
6. Call `touch_last_seen()` (throttled in SQL to once per 10 minutes).
7. Set security headers (`lib/security.ts`) and `Cache-Control: private, no-store` for signed-in responses.

## Front end

- Server-rendered pages. Forms post to the same page and use Post/Redirect/Get with a flash cookie.
- No React islands. Interactivity is vanilla TypeScript loaded as external bundles, which keeps a strict nonce-based CSP (`script-src 'self' 'nonce-…'`, no `unsafe-inline` in production). Astro is configured with `assetsInlineLimit: 0` and `inlineStylesheets: 'never'`.
- Every feature works without JavaScript. See [INTERACTION-PATTERNS.md](INTERACTION-PATTERNS.md).
- Styles: `@pajarito/design-system/pajarito.css` plus `apps/web/src/styles/app.css` (tokens only, no raw colors).
- Fonts are self-hosted via Fontsource (Inter, Manrope, Noto Sans SC). Icons are Lucide outline (`@lucide/astro`), registered in `components/Icon.astro`.

## Security headers

`lib/security.ts`: CSP (`default-src 'self'`, nonce scripts, `frame-ancestors 'none'`, `form-action 'self'`, `object-src 'none'`), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and HSTS outside local. In `astro dev`, `script-src` allows `'unsafe-inline'` for Vite. Details: [SECURITY.md](SECURITY.md).

## Rate limiting

| Where                            | Limit                                    |
| -------------------------------- | ---------------------------------------- |
| `create_demand`                  | 20 per user per hour                     |
| `submit_proposal`                | 30 per user per hour                     |
| `report_demand`                  | 20 per user per day                      |
| Login (`lib/http.ts` `throttle`) | 20 / 15 min per IP, 8 / 15 min per email |
| Login code requests              | 3 / 15 min per email                     |
| Password reset                   | 10 / h per IP, 3 / h per email           |
| Invitation acceptance            | 10 / 15 min per IP                       |
| `org_create_invitation`          | 50 per org admin per day                 |
| Supabase Auth                    | `config.toml` `[auth.rate_limit]`        |

The web throttle is in-process memory and keys IPs from `X-Forwarded-For`. A multi-instance or proxied deployment needs a shared store and a trusted proxy configuration (see [DEPLOYMENT.md](DEPLOYMENT.md)).

## Shared domain package

`@pajarito/domain` has three entry points: `.` (everything), `./i18n`, `./privacy`. It depends only on Zod. The web app bundles it server-side and in browser scripts (`privacy-fields.ts`). A native app can import the same package. Integration tests (`apps/web/integration/parity.test.ts`) assert that TS enums, privacy screening and `next_actor` match SQL.

## Deployment target

Today the app builds with `@astrojs/node` in standalone mode (`node ./dist/server/entry.mjs`). The target is Cloudflare Workers, which needs the Cloudflare adapter first. Nothing is deployed. See [DEPLOYMENT.md](DEPLOYMENT.md).

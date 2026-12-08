# Information architecture

## Site map

```mermaid
flowchart TD
    L["/ landing"] --> LOGIN["/login"]
    L --> INV["/invite"]
    LOGIN --> FP["/forgot-password"] --> CB["/auth/callback"] --> RP["/reset-password"]
    LOGIN --> HOME["/app — Home"]
    INV --> HOME
    HOME --> DISC["/app/discover"]
    DISC --> DD["/app/demands/:id"]
    HOME --> MY["/app/my-demands"]
    MY --> NEW["/app/demands/new"]
    MY --> DD
    DD --> EDIT["/app/demands/:id/edit"]
    DD --> PD["/app/proposals/:id"]
    HOME --> PROP["/app/proposals"] --> PD
    PD --> CD["/app/connections/:id"]
    HOME --> CON["/app/connections"] --> CD
    HOME --> NOTIF["/app/notifications"] --> PD
    HOME --> ACC["/app/profile"] --> SET["/app/settings"]
    ACC -. org admin only .-> TEAM["/app/team"]
    HOME -. admin only .-> ADM["/admin"]
    ADM --> AO["/admin/organizations"] --> AOD["/admin/organizations/:id"]
    ADM --> AU["/admin/users"] --> AUD["/admin/users/:id"]
    ADM --> AI["/admin/invitations"]
    ADM --> AM["/admin/moderation"]
    ADM --> AA["/admin/audit"]
```

## Primary navigation

Defined in `apps/web/src/layouts/AppLayout.astro`. Layout rules come from `pajarito-design-system/src/shell.css`.

| Viewport     | Pattern                                                                                                    | Items                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1280 px    | Full sidebar (248 px) with labels                                                                          | Home, Discover, My demands, Proposals, Connections, Notifications (unread count), Account; Administration group for admins; "Publish a demand" button; user card; Sign out |
| 1024–1279 px | Compact sidebar (216 px), same items and labels                                                            | Same                                                                                                                                                                       |
| 768–1023 px  | Navigation rail (76 px): icons only, labels visually hidden but available to screen readers and as `title` | Same                                                                                                                                                                       |
| < 768 px     | Top bar (brand, back button, theme, notifications) + fixed bottom navigation                               | **Home, Discover, Publish, Proposals, Profile**                                                                                                                            |

The top bar is present at every width. On ≥ 768 px it shows breadcrumbs; on < 768 px it shows the brand and, on detail pages, a back button.

### Active state

Each item has a path pattern and receives `aria-current="page"` when it matches:

| Item                                    | Active on                                                       |
| --------------------------------------- | --------------------------------------------------------------- |
| Home                                    | `/app` (mobile: also `/app/connections*`, `/app/notifications`) |
| Discover                                | `/app/discover`, `/app/demands/:id` (not `/new`)                |
| My demands (desktop) / Publish (mobile) | `/app/my-demands`, `/app/demands/new`                           |
| Proposals                               | `/app/proposals*`                                               |
| Connections (desktop)                   | `/app/connections*`                                             |
| Notifications (desktop)                 | `/app/notifications`                                            |
| Account (desktop) / Profile (mobile)    | `/app/profile`, `/app/settings` (mobile: also `/admin*`)        |

Note: a demand detail page is marked under Discover even when the viewer owns it; the breadcrumb then points to My demands.

### Where secondary destinations live on mobile

| Destination    | Mobile entry points                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| My demands     | Publish tab → back/cancel from the form; Home counter "Active demands"                                                                       |
| Connections    | Home counter "Connections"; match banner on a proposal; notification links                                                                   |
| Notifications  | Bell in the top bar (dot when unread)                                                                                                        |
| Administration | Not in the bottom bar. Admins reach `/admin` from the sidebar on larger screens or by URL. Administration is web/desktop-first per the brief |
| Sign out       | Account navigation on `/app/profile` and `/app/settings` (mobile-only button)                                                                |

Gap: the brief asks to expose Connections from the Profile screen. `AccountNav.astro` has no Connections link.

## Secondary navigation

| Context        | Component                                                                                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discover scope | Tabs: Active / Historical / All                                                                                                                                      |
| My demands     | Tabs: Active / Drafts / History / Archived, with counts                                                                                                              |
| Proposals      | Tabs: Pending / Received / Sent / Matched / Closed; pending count                                                                                                    |
| Account        | `AccountNav`: Profile, Private contact, Organization, Security, Team (org admins only), Connections, Preferences, Help (sidebar on desktop, labelled chips ≤ 900 px) |
| Admin          | Tabs: Dashboard, Organizations, Users, Invitations, Moderation, Audit                                                                                                |

## Wayfinding

- Breadcrumbs (`nav aria-label`) on ≥ 768 px.
- Back button (`back` prop) on detail and form pages on < 768 px.
- Skip link to `#main` on every page.
- Every filter, tab and selected preview is in the URL, so back/forward and shared links restore the view.

## Notification destinations

`notificationHref()` sends every notification to `/app/proposals/:id`. Matched proposals link onward to the connection.

# Product brief

> pajarito · _Me lo contó un pajarito_ · _A little bird told me._
> La red de oportunidades inmobiliarias · The real estate opportunity network.

## What it is

pajarito is a private, invitation-only B2B network for real estate professionals in Uruguay. The pilot targets Montevideo.

It reverses the usual property portal. A professional publishes what a client wants to **buy** (a structured, anonymous demand). Other professionals find that demand and send **one private proposal**. The two sides exchange two controlled comments. If both accept, pajarito reveals their **professional** contact details and the negotiation continues outside the platform.

pajarito is not a property portal, a CRM, a chat tool or a transaction platform.

## Problem

From the founders' discovery interview (`pajarito-master-workspace/references/discovery/`):

- Purchase demand circulates through personal relationships and WhatsApp groups.
- Requests are re-posted repeatedly, are hard to search and get lost.
- No shared history or follow-up exists.
- The identity of the client with the capital must stay confidential until the professionals talk privately.

## Who uses it

Professionals, all with the same flexible account. Any professional can both publish and respond.

| Category (enum `professional_category`)          | Typical role                            |
| ------------------------------------------------ | --------------------------------------- |
| `real_estate_agent`, `real_estate_agency`        | Publishes client demands; also proposes |
| `developer`, `construction_company`, `architect` | Proposes projects and units             |
| `investor`                                       | Publishes investment demands; proposes  |

Final buyers do not have accounts. Their identity is never stored.

## Core loop

1. Emailed invitation into an organization → set name and password. Phone and WhatsApp are added later in Account.
2. Publish a structured demand (review step before publishing).
3. Discover demands by keyword, neighborhood, budget, type, bedrooms, purpose, stage and date (24 h, 48 h, 7 d, 30 d, custom), active or historical.
4. Send one private proposal (comment 1).
5. Owner responds with interest or decline (comment 2).
6. Both parties accept → match → contact exchange, audited.

## Principles

- Demand first. Confidentiality by design. Controlled interaction, no chat.
- Server-enforced privacy: the database decides what each user may see.
- Simple, fast publishing. Mobile-first. Spanish (Uruguay) first.
- No features ahead of the core loop.

## North Star metric

**Monthly Qualified Connections (MQC)**: unique accepted professional pairs per demand per calendar month. "Qualified" means both parties accepted. It does not mean verified solvency or a completed transaction. Computed by `public.admin_metrics()` and shown on `/admin`.

## Status

| Item                           | Status                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| Web MVP (Astro SSR + Supabase) | Built in `pajarito-platform`, runs locally                                             |
| Deployment                     | **Not done.** Nothing is published. See [DEPLOYMENT.md](DEPLOYMENT.md)                 |
| Private pilot                  | Gated on founder approval. See [ROADMAP.md](ROADMAP.md)                                |
| Native mobile                  | Plan only. See [NATIVE-MOBILE.md](NATIVE-MOBILE.md)                                    |
| Commercial model               | **Not validated.** The interview mentions that both sides might pay; no pricing exists |

Competitors were not analysed. Do not claim that no competitors exist.

## Related

[PRD.md](PRD.md) · [MVP-SCOPE.md](MVP-SCOPE.md) · [BUSINESS-RULES.md](BUSINESS-RULES.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md)

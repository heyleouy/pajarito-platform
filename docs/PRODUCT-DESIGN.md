# Product design

How the design brief (`prompts/02-PRODUCT-DESIGN.md`) is realised in the web MVP. Companion documents:

| Topic                       | Document                                                   |
| --------------------------- | ---------------------------------------------------------- |
| Every route and its states  | [SCREEN-INVENTORY.md](SCREEN-INVENTORY.md)                 |
| Navigation model            | [INFORMATION-ARCHITECTURE.md](INFORMATION-ARCHITECTURE.md) |
| Breakpoints and layouts     | [RESPONSIVE-DESIGN.md](RESPONSIVE-DESIGN.md)               |
| Components                  | [COMPONENT-LIBRARY.md](COMPONENT-LIBRARY.md)               |
| Forms, dialogs, enhancement | [INTERACTION-PATTERNS.md](INTERACTION-PATTERNS.md)         |
| Languages                   | [LOCALIZATION.md](LOCALIZATION.md)                         |
| Tokens and themes           | [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)                       |
| Rationale and deviations    | [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md)                 |
| Accessibility               | [ACCESSIBILITY.md](ACCESSIBILITY.md)                       |
| Visual QA evidence          | [VISUAL-QA.md](VISUAL-QA.md)                               |

## Experience principles

1. **Demand, not property.** No photos, galleries or listing aesthetics. The demand card leads with type + neighborhood, budget, then bedrooms, purpose, stage, publication date, status and proposal activity.
2. **Confidential by default, visibly.** Every demand shows "Cliente confidencial". Publishers and counterparts appear by category until a match. Privacy notices appear where people type free text, with live hints and server enforcement.
3. **Who acts next.** Proposal screens show a four-step stepper (Propuesta → Interés → Aceptación → Conexión), a "your turn" badge and a sentence explaining the next step.
4. **Understated match.** The match screen is a calm confirmation with the counterpart's professional contact and a reminder that negotiation continues outside pajarito.
5. **Fast publishing.** One form, segmented controls for taxonomies, suggestions for neighborhoods, formatted money parsing ("300.000", "USD 300 000"), a server-rendered review step, local autosave.
6. **Works without JavaScript.** Every action is a link or a form. Scripts only improve it.

## Visual language

- Pacific palette, dark theme as reference, light theme derived for contrast. Semantic tokens only; `app.css` has no raw colors.
- Manrope for the wordmark and headings, Inter for UI, Noto Sans SC for Chinese. Tabular numerals for money and counts.
- 4 px spacing scale, radii 8/12/16 px, 1 px borders, no heavy shadows, no gradients except the skeleton shimmer.
- Lucide outline icons from a single registry (`components/Icon.astro`).
- Motion 120–240 ms, disabled under `prefers-reduced-motion`.
- The supplied isotype SVG is used unchanged, with a dark-theme and a light-theme variant. The wordmark is live Manrope text.

## Key screens

| Screen                   | Design intent                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing `/`              | Positioning, four-step explanation, privacy statement, login and invitation entry                                                                       |
| Home `/app`              | Greeting, four workspace counters, pending actions, marketplace pulse (active and last-24 h demands), recent activity                                   |
| Discover `/app/discover` | Search bar, scope tabs (active/historical/all), filters pane (desktop) or bottom sheet (mobile/tablet), chips, sort, results, detail drawer at ≥ 768 px |
| Demand detail            | Facts grid, budget hero, requirements, anonymous publisher block; owner tools or proposal form or "already sent"                                        |
| Publish                  | Sectioned form → review card exactly as others will see it → publish or save draft                                                                      |
| Proposal detail          | Stepper, next-step notice, comment 1 and comment 2 as labelled blocks, acceptance status for "you" and "them", privacy notice, confirm dialogs          |
| Connection               | Match banner, counterpart identity, WhatsApp / phone / email actions, audit note, link back to the proposal and demand                                  |
| Account                  | Profile, private contact (lock icon), organization, security; preferences and help on `/app/settings`                                                   |
| Admin                    | Tabs: dashboard (metrics, MQC chart), organizations, users, invitations, moderation, audit; privacy notice on every admin page                          |

## Deviations from the brief

See [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md). In short: no React islands; no splash screen; no Profile → Connections entry point; skeletons and switches exist in CSS but pages do not use them; native designs are not built.

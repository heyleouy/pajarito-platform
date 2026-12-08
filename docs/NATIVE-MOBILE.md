# Native mobile

> **Plan only. Nothing is built.** Phase 07 starts only after the web MVP is validated in the private pilot **and** the founders authorize it. Publishing to the App Store or Google Play requires a separate authorization.

The detailed plan lives in `pajarito-mobile/docs/NATIVE-MOBILE-PLAN.md`. The `pajarito-mobile` repository is currently empty apart from that plan and its README.

## Summary

| Topic         | Plan                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack         | React Native + Expo (managed workflow, EAS Build), Expo Router, TypeScript strict                                                                                         |
| Not allowed   | A WebView wrapper around the web app; DOM components in React Native                                                                                                      |
| Backend       | The same Supabase project and the same RPCs as the web. No new business logic in the app                                                                                  |
| Shared code   | `@pajarito/domain` (taxonomies, Zod contracts, state machine, privacy screening, search parsing, formatting, i18n) and `@pajarito/design-system` tokens (`src/tokens.ts`) |
| Auth          | Supabase Auth email + password; session in `expo-secure-store`; invitation redemption stays on the web (it needs the service role, which must never ship in an app)       |
| Notifications | In-app list from the same `notifications` table; push notifications are a later, separately approved addition                                                             |
| Offline       | Read-only cache of last-seen screens; no queued writes                                                                                                                    |
| Navigation    | Tabs: Home, Discover, Publish, Proposals, Profile (same as web mobile)                                                                                                    |
| Accessibility | VoiceOver and TalkBack labels, dynamic type, 44/48 pt targets, reduced motion                                                                                             |
| Testing       | Unit tests on shared domain; Maestro flows for the mandatory scenario                                                                                                     |

## What the web MVP already provides for native

- All business rules in PostgreSQL. A native client calling the same RPCs gets the same validation, authorization, rate limits, notifications and audit.
- RLS that limits direct table reads to own rows, so a client SDK in the app cannot read other users' private data.
- Domain package with no DOM dependency (only Zod).
- Tokens as a TypeScript object usable from React Native styles.
- Brand app icons exist, but they are built from the **approximate** isotype vector and are not final for stores (`pajarito-brand-kit/docs/ASSET-STATUS.md`).

## Gaps to close before native work

- Final vector of the bird and app icon (founder decision).
- Decide whether invitation redemption gets a native flow (would need a server endpoint that holds the service role).
- Push provider and consent copy.
- A server-side rate-limit store for unauthenticated endpoints if a public API is exposed.

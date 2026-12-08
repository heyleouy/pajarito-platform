# Localization

## Locales

| Locale  | File                                | Role                                                                      | Status                                                      |
| ------- | ----------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `es-UY` | `packages/domain/src/i18n/es-UY.ts` | **Default and source.** Uruguayan Spanish with voseo ("Publicá", "tenés") | Pilot language                                              |
| `en-US` | `en-US.ts`                          | Adaptation                                                                | Slogan and descriptor approved; other copy is an adaptation |
| `pt-BR` | `pt-BR.ts`                          | Proposed adaptation                                                       | Pending founder review                                      |
| `zh-CN` | `zh-CN.ts`                          | Proposed adaptation                                                       | **Pending native-speaker review**                           |

The settings page shows a note that Portuguese and Simplified Chinese are proposed adaptations pending review (`account.languageNote`).

The same locale list exists as the `locale_code` enum in PostgreSQL and `LOCALES` in `taxonomy.ts`.

## Brand copy

| Key                | es-UY                                          | en-US                                         | pt-BR                                 | zh-CN            |
| ------------------ | ---------------------------------------------- | --------------------------------------------- | ------------------------------------- | ---------------- |
| `brand.name`       | pajarito                                       | pajarito                                      | pajarito                              | pajarito         |
| `brand.slogan`     | Me lo contó un pajarito                        | A little bird told me.                        | Um passarinho me contou.              | 小鸟告诉我的。   |
| `brand.descriptor` | La red de oportunidades inmobiliarias.         | The real estate opportunity network.          | A rede de oportunidades imobiliárias. | 房地产商机网络。 |
| `brand.campaign`   | Hay alguien buscando exactamente lo que tenés. | Someone is looking for exactly what you have. | (adaptation)                          | (adaptation)     |

Rules:

- The name is always lowercase **pajarito**, never translated, never "Pajarito App". This applies at the start of sentences too.
- Reproduce the ES and EN slogans exactly. The Spanish slogan has no final period in product UI; the reference screenshots show one. This is an open question ([OPEN-QUESTIONS.md](OPEN-QUESTIONS.md)).
- Source: `pajarito-brand-kit/docs/BRAND-GUIDELINES.md`.

## How locale is chosen

`src/middleware.ts`, first match wins:

1. Signed-in user's `professional_profiles.locale`.
2. `pj_locale` cookie (set by `/api/preferences`).
3. `Accept-Language` header (`negotiateLocale`: exact tag, then same language).
4. `es-UY`.

`<html lang>` is set to the active locale.

## Dictionary structure

- `es-UY.ts` is the source object. `Dict` is derived from its shape, and other locales must satisfy it, so a missing or extra key is a TypeScript error.
- Keys are dotted paths: `t('discover.title')`. `TKey` is a union of every valid key, so typos fail type checking.
- Dynamic keys built from enum values use `t.dyn(\`taxonomy.propertyType.${type}\`)`.
- Lists use `t.list('account.helpItems')`.
- Interpolation: `{name}` placeholders, `t('dashboard.greeting', { name })`.
- A missing key at runtime falls back to es-UY, then to the key itself.
- Database error codes map to `errors.codes.<code>`; field validation codes map to `errors.fields.<code>`.
- Notifications store no text; the UI renders `notifications.kinds.<kind>` with the demand reference.

## Plurals

A plural node is an object whose keys are only Intl plural categories (`zero`, `one`, `two`, `few`, `many`, `other`) and that has `other`:

```ts
resultsCount: { zero: 'Sin resultados', one: '{count} pedido', other: '{count} pedidos' },
```

`t(key, { count })` picks `zero` when `count === 0` and the node defines it; otherwise `Intl.PluralRules(locale).select(count)`; otherwise `other`. Objects that contain other keys (for example an enum map with an `other` value) are not treated as plurals.

## Adding or changing a key

1. Add the key to `es-UY.ts` in the right section.
2. Add the same key to `en-US.ts`, `pt-BR.ts` and `zh-CN.ts`. Type checking (`pnpm typecheck`) fails until all four match.
3. Use `t('section.key')` in the component. Do not hard-code UI strings in components.
4. For a new enum value, add it to the SQL enum (new migration), `taxonomy.ts`, and `taxonomy.<enum>.<value>` in all dictionaries. `apps/web/integration/parity.test.ts` compares SQL and TS enums.
5. Mark pt-BR / zh-CN copy for review in the pull request.

## Formatting

`packages/domain/src/format.ts`, all with `Intl`:

| Function                       | Example (es-UY)                                                         |
| ------------------------------ | ----------------------------------------------------------------------- |
| `formatMoney`                  | `USD 300.000` (currency code + locale grouping, no decimals)            |
| `formatBudget`                 | `USD 250.000 – 320.000`; a single budget renders as `USD 300.000`       |
| `formatMoneyCompact`           | Currency code + `Intl` compact notation (filter chips, connection rows) |
| `formatDate`, `formatDateTime` | Time zone `America/Montevideo`                                          |
| `formatRelative`               | "hace 3 horas" via `Intl.RelativeTimeFormat`                            |
| `demandRef`                    | `REQ-1031`                                                              |

Money values are stored with an ISO 4217 currency (`USD` default, `UYU` offered). There is no conversion.

## Typography for Chinese

`components.css` applies `Noto Sans SC` as fallback under `:lang(zh)`, with `line-break: strict`. Fonts are loaded from `@fontsource/noto-sans-sc` (400, 700).

## Search language

Full-text search uses the PostgreSQL `spanish` configuration on unaccented, lowercased text. The search vector includes Spanish and English synonyms for property types, purposes and stages (`app.demand_terms`). Portuguese and Chinese search terms are not indexed.

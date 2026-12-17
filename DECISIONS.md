# Decisions

A running log of choices that shape the implementation. Newest context first is not required; entries
are grouped by area.

## Stack

- **PocketBase as the whole backend.** Auth, SQLite, file storage, access rules and JS hooks cover the
  brief without a separate Node service. Custom commerce logic that must not be client-trusted lives in
  `pb_hooks/`.
- **Axios for CRUD, PocketBase SDK for auth/files.** Axios gives one place for base URL, auth header,
  timeouts and error normalization; the SDK handles token persistence and file URL construction.
- **TanStack Query for server state, Zustand only for cart/auth/toast.** No duplicated server data in
  client stores.
- **Zod 4 + React Hook Form.** Schemas are shared by UI validation and typed form values. `z.number()`
  with `valueAsNumber` is used rather than `z.coerce` so resolver types stay exact.

## Data and money

- **All money stored as integer kobo.** No floats in the database or totals. Formatting only in
  `src/lib/money.ts`.
- **Orders and order items are snapshots.** Name, image, SKU, variant label and unit price are copied at
  purchase time so later catalogue edits cannot rewrite history.
- **Order/item/payment writes are server-only.** Their collection rules are empty; the checkout and
  admin hooks write them through `$app` transactions.
- **Products keep both variants and an aggregate stock.** Variants are the source of truth for
  purchasable stock; `products.stock` is kept in sync for listing filters and quick availability. Both
  are decremented on checkout and restored on cancellation/refund.
- **`created`/`updated` autodate fields are declared explicitly.** PocketBase ≥0.23 does not add them to
  custom collections, and sorting on a missing field returns 400.

## Cart

- **Client-persisted cart, server-validated checkout.** Guests get a working cart immediately; the
  server re-prices every line and re-checks stock at quote and checkout. A server-side cart collection
  would add sync complexity without improving the security property, because totals are recomputed
  anyway.
- **Guest cart is not merged into a server cart on login** (there is no server cart); it simply remains
  the customer's cart. This is intentional and documented rather than silently dropped.

## Payments

- **Monnify hosted checkout + server verification.** The browser only ever sees Monnify's
  `checkoutUrl`. Paid status is set exclusively by `/api/omaha/payments/verify` after a
  server-to-server Monnify query that checks payment status, reference, amount (naira, converted from
  kobo) and currency. Pending payments leave the order pending instead of cancelling it.
- **Mock mode is explicit and guarded.** `MONNIFY_MOCK_MODE=1` with no Monnify keys produces a local
  callback that still goes through the verification endpoint. Without the flag, checkout returns an
  order with a payment error instead of faking success.
- **Refunds are recorded and stock-restoring.** With real keys the server calls Monnify's refund
  endpoint using the stored transaction reference; in mock/manual mode the refund is recorded with
  verification metadata. Monnify must enable refund API access for the account.
- **Email is environment-driven.** PocketBase SMTP settings and the app URL are synced from environment
  variables on startup (Brevo SMTP on the free tier). Auth email templates link to the storefront's
  `/reset-password` and `/verify-email` routes.

## Security

- **Admin checks on the server.** `role = "admin"` is enforced in hooks and in collection rules. Route
  guards are UX only.
- **Statuses are allow-listed** in the admin hook; clients cannot set `paid` or arbitrary transitions.
- **Checkout is transactional and idempotent per reference.** Stock is reserved inside the same
  transaction as the order, preventing overselling between concurrent checkouts.
- **JSVM handlers require their module inside each handler.** PocketBase serializes every handler into
  an isolated program, so top-level bindings are not in scope. This is why each route begins with
  `require('${__hooks}/lib/omaha.js')`.

## Brand and content

- **Brand identity is code; operations are data.** Name, palette, fonts, contact and currency live in
  `src/config/brand.ts`; fees, thresholds, announcement and support email live in `store_settings` and
  are editable in admin. Colours are applied as CSS variables at boot.
- **Editorial design system, not a dashboard on the storefront.** Serif display type, bone/ink palette,
  thin rules, square imagery, restrained motion. The admin is denser and utilitarian by contrast.
- **Seed data is clearly demo data.** `.test` emails, `OMH-SEED` order numbers and `scripts/seed.mjs`
  make it obvious what is not production content.

## Package manager

- **pnpm instead of npm.** pnpm links every package from one content-addressable global store, so
  dependencies shared with other projects are not re-downloaded or duplicated on disk. Versions were
  carried over from the npm lockfile with `pnpm import`, then `package-lock.json` was removed, so the
  resolved versions did not change. `packageManager` pins pnpm 10.33.2 and `pnpm.onlyBuiltDependencies`
  allows esbuild's install script (pnpm 10 blocks dependency build scripts by default).

## Testing

- **Vitest for pure/unit logic** (money, cart clamping, validation, filter building, auth delegation).
- **A scripted API smoke test for the parts that matter financially** (server pricing, overselling,
  reservation, verification, admin authorization, refund restoration). It cleans up after itself.
- **Playwright was not added.** Browser E2E would duplicate the smoke coverage without credentials for
  real payments; the extra dependency and flakiness were not justified for this delivery.

## Dependencies added beyond the brief

- `@hookform/resolvers` — required to connect Zod schemas to React Hook Form.
- `@tanstack/react-query` — explicitly requested for server state.
- `tailwindcss` v4 + `@tailwindcss/vite` — requested stack; v4 uses the Vite plugin instead of PostCSS.
- Test-only: `vitest`, `jsdom`, `@testing-library/*`. No runtime impact.

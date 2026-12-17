# Handoff — OMAHA commerce

## What this is

A production-shaped e-commerce application for a premium Lagos bag brand: editorial storefront, full
customer accounts, server-verified Monnify checkout, and an admin back office for products, variants,
inventory, orders, refunds, customers, reviews, coupons and store settings.

Frontend: React 19 + TypeScript + Vite + Tailwind v4 + React Router + TanStack Query + Zustand.
Backend: PocketBase 0.40 (SQLite, auth, file storage, JS hooks), schema as migrations.

## Status

Feature-complete against the brief. Storefront, auth, account area, cart, checkout, payment
verification, order confirmation/tracking, admin dashboard and inventory are implemented and wired to
the real backend. Typecheck, lint and production build pass; unit tests and the API smoke test pass.

## Run it

```bash
pnpm install
# put PocketBase 0.40.x in pocketbase/ (binary is gitignored)
pnpm pb                  # terminal 1 — migrations apply automatically
pnpm seed                # once, creates demo catalogue/customers/orders
pnpm dev                 # terminal 2 — http://127.0.0.1:5173
```

Local checkout without Monnify keys:

```bash
pnpm pb:mock
```

App admin: http://127.0.0.1:5173/admin — `admin@omaha.test` / `OmahaAdmin123!`
Customer: `ada@omahabags.test` / `Customer123!`
PocketBase dashboard: http://127.0.0.1:8090/_/ (same superuser credentials)

## Environment

Copy `.env.example` to `.env` for the frontend (`VITE_POCKETBASE_URL`). Server variables — Monnify
(`MONNIFY_API_KEY`, `MONNIFY_SECRET_KEY`, `MONNIFY_CONTRACT_CODE`, `MONNIFY_ENV`, `MONNIFY_MOCK_MODE`),
Brevo SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_SENDER_EMAIL`),
`APP_ORIGIN`, `PB_PUBLIC_URL` — belong in the PocketBase process environment (`.env.server.example`),
never in Vite variables.

## What was verified

- `pnpm typecheck`, `pnpm lint`, `pnpm build` — all exit 0.
- `pnpm test` — 32 Vitest tests across money, cart operations/stock clamping, checkout/auth/review/
  inventory validation, product filter construction and auth service delegation.
- `pnpm smoke` — 24 API checks against the running backend: server-side quote pricing, client price
  tampering ignored, over-stock rejection, order creation, variant and aggregate stock reserved,
  guest/customer rejection on admin routes, admin stats, customer blocked from editing order totals,
  payment verification (paid + idempotent), admin refund restoring stock, cleanup.
- Storefront dev server responds with HTTP 200 and the production bundle builds.

## Not verified / needs attention

- **Real Monnify transactions.** No Monnify keys were available. The initialize/verify/refund code
  paths were exercised against a local Monnify-compatible mock HTTP server and in mock mode, not the
  real Monnify sandbox. Refund API access must be enabled by Monnify.
- **Real Brevo delivery.** Password reset was verified end-to-end with a local SMTP capture server
  (email delivered, link opened `/reset-password?token=...`, password changed, login succeeded).
  Add real Brevo SMTP credentials in the server environment to deliver to real inboxes.
- **Browser click-through of every admin flow** was not performed; pages compile, routes resolve and
  the API endpoints they call are covered by the smoke test.
- Product photography in `public/images/` is editorial placeholder imagery; replace it through the
  admin product/category forms.

## Code map

- `src/config/brand.ts` — all brand identity, palette, contact, currency.
- `src/app/router.tsx`, `guards.tsx`, `AuthProvider.tsx` — routing and auth bootstrapping.
- `src/services/` — typed API layer; `src/features/*/queries.ts` — query/mutation hooks.
- `src/pages/admin/` — dashboard, products, categories, orders, customers, inventory, reviews, coupons,
  settings.
- `pb_hooks/main.pb.js` — custom routes, env-driven SMTP/app settings and guard hooks;
  `pb_hooks/lib/omaha.js` — pricing, stock, coupons, Monnify and order helpers.
- `pb_migrations/` — collection schema, rules, indexes, settings seed and autodate fields.
- `scripts/seed.mjs`, `scripts/smoke.mjs`.

## Operational notes

- Back up `pocketbase/pb_data` (SQLite + uploads).
- `orders`, `order_items` and `payments` are server-written; do not add client write rules.
- Payment status changes only through verified Monnify transactions or admin refunds.
- Enable `MONNIFY_MOCK_MODE` only for local development.
- Deployment/CI-CD steps are in `DEPLOYMENT.md`; workflows are in `.github/workflows/`.
- Every PocketBase JSVM handler requires `lib/omaha.js` inside the handler body; do not hoist it to file
  scope (handlers execute in isolated programs).

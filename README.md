# OMAHA — premium bag commerce

A complete storefront and back office for a made-in-Lagos bag atelier. React + TypeScript + Vite on the
front, PocketBase (SQLite, auth, file storage, server hooks) on the back, Monnify for card, bank
transfer and USSD payments, Nigerian Naira (₦) throughout.

Brand identity lives in [`src/config/brand.ts`](src/config/brand.ts) — name, logo wordmark, colours,
fonts, contact details and currency. Operational settings (shipping fees, free-shipping threshold, tax,
announcement bar, support email) are editable in **Admin → Settings** and stored in PocketBase.

---

## Quick start

Requirements: Node 20+, pnpm 10, and the PocketBase binary (not committed).

This project uses pnpm, so packages are hard-linked from a shared global store (`pnpm store path`) instead of being copied into every project — repeat installs and other pnpm projects reuse the same files.

```bash
# 1. dependencies
pnpm install

# 2. download PocketBase 0.40.x for your OS into pocketbase/
#    https://github.com/pocketbase/pocketbase/releases
#    e.g. pocketbase/pocketbase.exe on Windows, pocketbase/pocketbase on macOS/Linux

# 3. environment
cp .env.example .env            # Vite reads VITE_* from here

# 4. start the backend (migrations run automatically on first start)
pnpm pb

# 5. seed realistic demo data (12 products, variants, orders, reviews, coupons)
pnpm seed

# 6. start the storefront (second terminal)
pnpm dev
```

Storefront: http://127.0.0.1:5173
Admin dashboard: http://127.0.0.1:5173/admin
PocketBase dashboard: http://127.0.0.1:8090/_/

### Local payment testing

Real Monnify payments need `MONNIFY_API_KEY`, `MONNIFY_SECRET_KEY` and `MONNIFY_CONTRACT_CODE` in the
PocketBase environment (see `.env.server.example`). For local end-to-end checkout without keys, run
PocketBase in **mock mode** on any OS:

```bash
pnpm pb:mock
```

Mock mode only affects the server: checkout returns a Monnify-shaped response pointing at
`/checkout/callback?paymentReference=...`, and the callback calls the same server-side verification
endpoint used in production. The order is marked paid only after verification confirms status, amount
and currency. Never enable mock mode in production.

---

## Credentials (seed data)

| Role | Email | Password |
| --- | --- | --- |
| App administrator | `admin@omaha.test` | `OmahaAdmin123!` |
| PocketBase superuser | `admin@omaha.test` | `OmahaAdmin123!` |
| Customer | `ada@omahabags.test` | `Customer123!` |

The seed script is idempotent. It creates the superuser if missing, publishes products, variants and
categories, and adds sample orders in different states for dashboard testing.

---

## Environment variables

Frontend (public, bundled — never put secrets here):

| Variable | Purpose |
| --- | --- |
| `VITE_POCKETBASE_URL` | PocketBase origin, default `http://127.0.0.1:8090` |

Server (read only by PocketBase hooks, never bundled; template in `.env.server.example`):

| Variable | Purpose |
| --- | --- |
| `MONNIFY_API_KEY` | Monnify API key; required for real payments |
| `MONNIFY_SECRET_KEY` | Monnify secret key; never exposed to the browser |
| `MONNIFY_CONTRACT_CODE` | Monnify contract code; required for checkout initialization |
| `MONNIFY_ENV` | `sandbox` (default) or `live` |
| `MONNIFY_REDIRECT_URL` | Optional callback override; defaults to `APP_ORIGIN/checkout/callback` |
| `MONNIFY_MOCK_MODE` | `1` enables the explicit local test workflow; never in production |
| `APP_ORIGIN` | Storefront origin used for payment redirects and password-reset links |
| `PB_PUBLIC_URL` | Public PocketBase origin used for file URLs |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_TLS` | SMTP mail server (Brevo free tier works: `smtp-relay.brevo.com`, port 587) |
| `SMTP_SENDER_EMAIL`, `SMTP_SENDER_NAME` | From address and name for password-reset and verification emails |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth2 client credentials for "Sign in with Google" (redirect URI: `<PB_PUBLIC_URL>/api/oauth2-redirect`); can also be set in PocketBase dashboard under Users → Options → OAuth2 |

---

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Vite dev server on 127.0.0.1:5173 |
| `pnpm pb` | PocketBase on 127.0.0.1:8090 with hooks + migrations |
| `pnpm pb:mock` | Same, with explicit Monnify mock mode for local checkout |
| `pnpm seed` | Idempotent demo data |
| `pnpm typecheck` | `tsc -b` |
| `pnpm lint` | ESLint (flat config) |
| `pnpm test` | Vitest unit tests |
| `pnpm smoke` | API smoke test (needs PocketBase running, mock mode recommended) |
| `pnpm build` | Typecheck + production bundle |

---

## Architecture

```
src/
  app/           router, providers, guards, error boundary
  components/    ui primitives, layout, products, cart, orders, admin
  features/      TanStack Query hooks per domain (products, cart, orders, admin…)
  hooks/         page meta, debounce, recently viewed
  lib/           axios, pocketbase client, money, images, validations, utils
  pages/         storefront, auth, account, admin (lazy loaded)
  services/      typed API layer (Axios + PocketBase SDK where appropriate)
  stores/        Zustand cart, auth, toast
  config/        brand identity, editorial copy, runtime theme
  types/         domain and API models
pb_hooks/
  lib/omaha.js   pricing, stock, coupons, Monnify, order helpers (require()d per handler)
  main.pb.js     custom routes and guard hooks
pb_migrations/   reproducible schema, rules, indexes, settings seed, autodate fields
scripts/         seed.mjs, smoke.mjs
```

**State split:** server data in TanStack Query, cart in Zustand with `persist`, auth in a small store
mirroring PocketBase's `authStore`, UI state local. Axios handles CRUD; the PocketBase SDK is used for
auth, file URLs and password flows.

**Money:** every amount is an integer number of kobo (`₦1 = 100`). Formatting is centralised in
`src/lib/money.ts`.

**Cart:** persisted client-side for guests and customers; the server re-prices and re-validates every
line at quote and checkout, so browser prices are never trusted.

---

## PocketBase schema

| Collection | Purpose / notable fields |
| --- | --- |
| `users` | auth: name, phone, avatar, `role` (`customer`/`admin`) |
| `categories` | name, slug, description, image, featured, sort_order |
| `products` | name, slug, descriptions, price/discount_price (kobo), SKU, images, category, featured, best_seller, published, tags, colors, sizes, specs (JSON), SEO, aggregate `stock`, rating cache |
| `product_variants` | product, color, size, SKU, price_override, stock |
| `addresses` | owner, recipient, phone, address, city, state, country, postal code, instructions, is_default |
| `wishlist_items` | user + product, unique per pair |
| `orders` | order_number, user (optional), customer snapshot, address snapshot, subtotal/shipping/discount/total, payment provider/reference/status, status, tracking, notes, paid_at |
| `order_items` | order + product/variant, name/image/SKU/variant/unit-price snapshots, quantity, total |
| `payments` | order, provider, reference, amount, status, verification JSON, transaction date |
| `reviews` | user, product, rating, title, content, verified_purchase, status (`pending`/`approved`/`rejected`), author_name |
| `coupons` | code, percent/fixed, value, min purchase, max discount, starts/expires, usage limit/count, active |
| `newsletter_subscribers` | email, status, source |
| `inventory_logs` | product/variant, adjustment, reason, admin, previous/next stock |
| `store_settings` | singleton: shipping fee, free-shipping threshold, tax, announcement, support email, socials |

Relationships use PocketBase relations with cascade deletes where appropriate. Order and payment
records are written only by server hooks; collection create/update/delete rules for `orders`,
`order_items` and `payments` are empty so clients cannot alter money or status.

### Server API routes

| Route | Auth | Purpose |
| --- | --- | --- |
| `POST /api/omaha/quote` | public | server-side pricing, coupon, stock validation |
| `POST /api/omaha/checkout` | public/optional auth | atomic order + reservation + payment init |
| `POST /api/omaha/payments/initialize` | public + order details | retry payment for an unpaid order |
| `POST /api/omaha/payments/verify` | public | Monnify verification, idempotent paid transition |
| `GET /api/omaha/orders/lookup` | public + order number/email | guest order tracking |
| `GET /api/omaha/admin/stats` | admin | dashboard aggregates |
| `POST /api/omaha/admin/orders/{id}/status` | admin | controlled status transitions, stock restore on cancel |
| `POST /api/omaha/admin/orders/{id}/refund` | admin | stock restore + payment refund record |
| `POST /api/omaha/admin/inventory/adjust` | admin | atomic stock adjustment + inventory log |

Server hooks also guard user creation (no self-assigned admin role), review moderation, newsletter
duplicates and order snapshot integrity.

---

## Security model

- Public read access only to published products and categories.
- Customers can read/update only their own profile, addresses, wishlist and orders.
- Order totals, stock and payment status are computed and written server-side.
- Checkout runs in a transaction: price/stock validation, stock reservation, order + items + payment.
- Payment success redirects are never trusted; the server calls Monnify verify and checks status,
  amount and currency before marking an order paid.
- Admin routes verify the user's `role` on the server, not just the route guard.
- Monnify keys and the mock flag exist only in the server environment.

---

## Tests

```bash
pnpm test       # Vitest: money, cart, validation, filtering, auth service
pnpm smoke  # 26 API checks: pricing, overselling, stock, payment verify, admin auth, refunds
```

`pnpm smoke` needs PocketBase running and seeded. It creates a test order, verifies payment, refunds
it (restoring stock) and deletes it, so it leaves the database as it found it.

---

## Deployment and CI/CD

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the full walkthrough:

- Storefront: Cloudflare Pages via `.github/workflows/deploy.yml` (build with `VITE_POCKETBASE_URL`).
- Backend: PocketBase + Caddy on an Oracle Cloud Ubuntu VM, deployed over SSH by the same workflow.
- Email: Brevo free SMTP (300 emails/day) for password reset and verification; configure it in
  `/opt/omaha/omaha.env` on the server. The reset link opens `/reset-password?token=...`.
- Secrets: Monnify and Brevo values live only in the server environment file, never in the repo.
- Back up `/opt/omaha/pb_data` (SQLite database and uploaded product images).

---

## Remaining work

- Real Monnify transactions need sandbox/live keys; the HTTP integration was tested against a local
  Monnify-compatible mock server, not the real Monnify sandbox.
- Monnify API refunds must be enabled for your Monnify account before the admin refund button can refund
  through Monnify.
- Password-reset and verification emails need real Brevo SMTP credentials. The flow was tested with a
  local SMTP capture server, not a real Brevo mailbox.
- Guest wishlists prompt sign-in by design; wishlists are server-side per customer.

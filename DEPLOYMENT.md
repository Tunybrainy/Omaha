# Deployment and CI/CD

Target setup:

- **Storefront:** GitHub Actions builds `dist/` and uploads it to **Cloudflare Pages**.
- **Backend:** GitHub Actions copies `pb_hooks/` and `pb_migrations/` over SSH to an **Oracle Cloud** VM, then restarts PocketBase under systemd.
- **HTTPS:** Caddy on the VM gets and renews a free Let's Encrypt certificate.
- **Email:** **Brevo** free SMTP (300 emails/day) sends password-reset emails.
- **Payments:** **Monnify** hosted checkout; verification and refunds run on the PocketBase server.

```
GitHub push / PR
   -> CI checks: typecheck, lint, test, build
   -> Deploy (master only):
        Cloudflare Pages  <- dist/ (VITE_POCKETBASE_URL)
        Oracle Cloud VM   <- pb_hooks/, pb_migrations/ -> systemd restart
                              PocketBase :8090 <- Caddy HTTPS
                              Monnify API, Brevo SMTP
```

## 1. Accounts and domains

You need:

- GitHub repository: `Tunybrainy/Omaha`
- Cloudflare account (Pages project)
- Oracle Cloud Always Free VM running Ubuntu (Ampere ARM or AMD x86_64)
- A domain, with DNS on Cloudflare (recommended)
- Brevo account (free)
- Monnify merchant account (sandbox first, then live)

Create two DNS records:

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `@` or `www` | your Cloudflare Pages project (`<project>.pages.dev`) |
| A | `api` | public IP of the Oracle VM |

Wait for DNS before starting Caddy.

## 2. Brevo SMTP (free password-reset email)

1. Create a free account at <https://www.brevo.com>.
2. Go to **Senders, Domains & Dedicated IPs** and authenticate your sending domain (SPF/DKIM). For a quick test you can verify a single sender email instead.
3. Go to **SMTP & API -> SMTP** and copy the **SMTP login** and create an **SMTP key**.
   Use the SMTP key, not an API key.
4. Use these settings in `/opt/omaha/omaha.env` on the Oracle server:

   ```
   SMTP_HOST=smtp-relay.brevo.com
   SMTP_PORT=587
   SMTP_USERNAME=<your Brevo SMTP login>
   SMTP_PASSWORD=<your Brevo SMTP key>
   SMTP_TLS=0
   SMTP_SENDER_EMAIL=no-reply@yourdomain.com
   SMTP_SENDER_NAME=OMAHA
   ```

5. Set `APP_ORIGIN=https://your-storefront-domain` too. PocketBase puts this
   origin in the reset link: `{APP_ORIGIN}/reset-password?token=...`.

On startup, `pb_hooks/main.pb.js` copies these SMTP/meta values into PocketBase
settings. The reset and verification templates are set by migration
`pb_migrations/1758000300_monnify_and_email.js`.

## 3. Monnify settings

In the Monnify dashboard go to **Developers -> API Keys & Contracts** and copy:

- API key -> `MONNIFY_API_KEY`
- Secret key -> `MONNIFY_SECRET_KEY`
- Contract code -> `MONNIFY_CONTRACT_CODE`

Set `MONNIFY_ENV=sandbox` while testing and `MONNIFY_ENV=live` for production.
`sandbox` uses `https://sandbox.monnify.com`; `live` uses `https://api.monnify.com`.
Set `MONNIFY_REDIRECT_URL=https://your-storefront-domain/checkout/callback` if it
differs from `APP_ORIGIN/checkout/callback`.

Notes:

- Refunds need Monnify to enable refund API access for your account. Without it,
  the admin refund action returns Monnify's error; refund from the Monnify dashboard.
- The storefront redirect is never trusted. `/api/omaha/payments/verify` calls
  Monnify, checks `paymentStatus = PAID`, confirms the amount is at least the
  order total, and checks currency `NGN` before marking an order paid.
- `MONNIFY_MOCK_MODE=1` is only for local testing with `pnpm pb:mock`. Never set
  it on the server.

## 4. Oracle Cloud backend setup (one time)

1. Create an **Always Free** VM (Ubuntu 22.04/24.04, Ampere A1 or AMD micro).
2. In the OCI console, add ingress rules for TCP **80** and **443** to the VM's
   security list / network security group.
3. On the VM, open the same ports in the local firewall (Oracle Ubuntu images
   ship with iptables rules that block them):

   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```

4. Copy this repository to the VM (or just copy `deploy/oracle/bootstrap.sh`) and run:

   ```bash
   sudo bash deploy/oracle/bootstrap.sh api.yourdomain.com
   ```

   The script installs Caddy, downloads PocketBase `0.40.6` for the VM
   architecture, creates `/opt/omaha`, writes the systemd service and Caddyfile,
   and starts both. `deploy/oracle/omaha.service` and
   `deploy/oracle/Caddyfile.template` show the generated files.

5. Edit `/opt/omaha/omaha.env` with the real Monnify, Brevo and origin values,
   then restart:

   ```bash
   sudo systemctl restart omaha
   journalctl -u omaha -n 50 --no-pager
   curl -fsS http://127.0.0.1:8090/api/health
   curl -fsS https://api.yourdomain.com/api/health
   ```

6. Create the PocketBase superuser and app admin:

   ```bash
   sudo -u ubuntu /opt/omaha/pocketbase superuser upsert you@example.com 'a-strong-password' --dir=/opt/omaha/pb_data
   ```

   Open `https://api.yourdomain.com/_/`, sign in, and create a record in
   `users` with `role = admin` for the store dashboard. Do **not** run
   `pnpm seed` in production; it adds demo products, orders and customers.

7. Backups: `/opt/omaha/pb_data` holds SQLite and uploaded images. Schedule a
   copy off the VM (Oracle Cloud backups, or a cron `tar` + object storage).

## 5. Cloudflare Pages setup (one time)

1. In Cloudflare Dashboard -> **Workers & Pages**, create a **Pages** project
   named `omaha` (or set the `CLOUDFLARE_PAGES_PROJECT` repository variable to
   your project name). Choose **Direct Upload**; GitHub Actions will upload.
2. Create a scoped Cloudflare API token: **My Profile -> API Tokens -> Create
   Token -> Custom token** with permission **Account -> Cloudflare Pages -> Edit**.
   Copy the token and your **Account ID**.
3. Attach your custom domain (for example `www.yourdomain.com`) to the Pages
   project under **Custom domains**. Also make sure `APP_ORIGIN` on the backend
   is exactly this URL (scheme + host, no trailing slash).
4. SPA fallback for client-side routes such as `/admin` and `/reset-password` is
   handled by `wrangler.jsonc` (`assets.not_found_handling: single-page-application`).

Frontend environment variables are baked in at build time. Only one is needed:

- `VITE_POCKETBASE_URL = https://api.yourdomain.com`

## 6. GitHub Actions secrets and variables

Add these under **Repository -> Settings -> Secrets and variables -> Actions**.

Secrets:

| Secret | Used by | Value |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | frontend deploy | Cloudflare token with Pages: Edit |
| `CLOUDFLARE_ACCOUNT_ID` | frontend deploy | Cloudflare account ID |
| `ORACLE_SSH_KEY` | backend deploy | Private SSH key for the VM (no passphrase) |
| `ORACLE_KNOWN_HOSTS` | backend deploy | Output of `ssh-keyscan -H <VM_PUBLIC_IP>` |
| `ORACLE_HOST` | backend deploy | VM public IP or hostname |
| `ORACLE_USER` | backend deploy | SSH user that owns `/opt/omaha`, usually `ubuntu` |
| `ORACLE_SSH_PORT` | backend deploy | SSH port, usually `22` |

Variables:

| Variable | Used by | Value |
| --- | --- | --- |
| `VITE_POCKETBASE_URL` | CI build and frontend deploy | `https://api.yourdomain.com` |
| `CLOUDFLARE_PAGES_PROJECT` | frontend deploy | Pages project name, for example `omaha` |

For the Oracle VM, add the public key from the GitHub deploy key pair to
`~/.ssh/authorized_keys` for `ORACLE_USER`. The private key must be a dedicated
deploy key, not your personal key.

## 7. How the workflows run

- `.github/workflows/ci.yml` runs on every pull request and push:
  installs with pnpm, runs `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
  It does not deploy.
- `.github/workflows/deploy.yml` runs on push to `master` (or manually from the
  Actions tab):
  1. **check** runs the same quality checks first.
  2. **frontend** builds `dist/` with `VITE_POCKETBASE_URL` and uploads it to
     Cloudflare Pages with `wrangler-action`.
  3. **backend** rsyncs `pb_hooks/` and `pb_migrations/` to `/opt/omaha/`,
     restarts `omaha`, and waits for `http://127.0.0.1:8090/api/health`.
     If the health check fails, the job fails and prints the last 60 service logs.

PocketBase applies new migrations during restart. Always test migrations locally
with `pnpm pb` before merging.

### Rollback

- **Frontend:** Cloudflare Pages keeps every deployment. Open the Pages project
  -> Deployments -> choose the previous deployment -> **Rollback**.
- **Backend:** re-run the workflow from the previous commit, or on the VM
  restore `/opt/omaha/pb_data` / `/opt/omaha/pb_hooks` from backup. Migrations
  are forward-only in normal operation; take a backup before schema changes.

## 8. Local checks before pushing

```bash
pnpm pb:mock        # terminal 1: explicit mock payments, no Monnify keys
pnpm seed           # once, demo data
pnpm dev            # terminal 2: storefront
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm smoke          # API smoke test against the running mock backend
```

Local SMTP is optional. Export `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`,
`SMTP_PASSWORD`, `APP_ORIGIN` before `pnpm pb` to test reset emails with a real
or local SMTP server. Without `SMTP_HOST`, PocketBase keeps SMTP disabled.

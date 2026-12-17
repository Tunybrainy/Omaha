#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu Oracle Cloud VM (Always Free Ampere or AMD).
# Run on the server after pointing an A record (for example api.yourdomain.com)
# at the VM's public IP:
#
#   sudo bash deploy/oracle/bootstrap.sh api.yourdomain.com
#
# Optional environment:
#   DEPLOY_USER=ubuntu   Linux user that owns /opt/omaha and receives deploys
#   PB_VERSION=0.40.6    PocketBase release to download
set -euo pipefail

API_DOMAIN="${1:-}"
DEPLOY_USER="${DEPLOY_USER:-ubuntu}"
PB_VERSION="${PB_VERSION:-0.40.6}"
APP_DIR="/opt/omaha"
ENV_FILE="${APP_DIR}/omaha.env"

if [ -z "$API_DOMAIN" ]; then
  echo "Usage: sudo bash $0 <api-domain>" >&2
  exit 1
fi
if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script with sudo." >&2
  exit 1
fi
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  echo "User ${DEPLOY_USER} does not exist. Set DEPLOY_USER to your SSH user." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg unzip rsync debian-keyring debian-archive-keyring apt-transport-https

# Caddy (automatic HTTPS reverse proxy)
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update
  apt-get install -y caddy
fi

# PocketBase binary for this CPU architecture
case "$(uname -m)" in
  x86_64) PB_ARCH="amd64" ;;
  aarch64 | arm64) PB_ARCH="arm64" ;;
  *)
    echo "Unsupported CPU architecture: $(uname -m)" >&2
    exit 1
    ;;
esac

mkdir -p "$APP_DIR/pb_hooks" "$APP_DIR/pb_migrations" "$APP_DIR/pb_data"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
curl -fsSL \
  "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${PB_ARCH}.zip" \
  -o "$TMP_DIR/pocketbase.zip"
unzip -o "$TMP_DIR/pocketbase.zip" pocketbase -d "$TMP_DIR"
install -m 755 "$TMP_DIR/pocketbase" "$APP_DIR/pocketbase"
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "$APP_DIR"

# Runtime environment. Edit this file with real Monnify, Brevo and origin values.
if [ ! -f "$ENV_FILE" ]; then
  cat > "$ENV_FILE" <<EOF
# Runtime secrets for PocketBase. Keep this file private (chmod 600).
MONNIFY_API_KEY=replace_with_monnify_api_key
MONNIFY_SECRET_KEY=replace_with_monnify_secret_key
MONNIFY_CONTRACT_CODE=replace_with_monnify_contract_code
MONNIFY_ENV=sandbox
MONNIFY_MOCK_MODE=0

APP_ORIGIN=https://replace-with-storefront.pages.dev
PB_PUBLIC_URL=https://${API_DOMAIN}

SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USERNAME=replace_with_brevo_smtp_login
SMTP_PASSWORD=replace_with_brevo_smtp_key
SMTP_TLS=0
SMTP_SENDER_EMAIL=no-reply@yourdomain.com
SMTP_SENDER_NAME=OMAHA
EOF
  chmod 600 "$ENV_FILE"
fi

# systemd service
cat > /etc/systemd/system/omaha.service <<EOF
[Unit]
Description=OMAHA PocketBase API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${DEPLOY_USER}
Group=${DEPLOY_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${ENV_FILE}
ExecStart=${APP_DIR}/pocketbase serve --http=127.0.0.1:8090 --dir=${APP_DIR}/pb_data --hooksDir=${APP_DIR}/pb_hooks --migrationsDir=${APP_DIR}/pb_migrations
Restart=on-failure
RestartSec=5
LimitNOFILE=4096

[Install]
WantedBy=multi-user.target
EOF

# Caddy reverse proxy
cat > /etc/caddy/Caddyfile <<EOF
${API_DOMAIN} {
	encode zstd gzip
	reverse_proxy 127.0.0.1:8090
}
EOF

systemctl daemon-reload
systemctl enable --now omaha
systemctl reload caddy 2>/dev/null || systemctl restart caddy

cat <<EOF

Setup complete for ${API_DOMAIN}.

Next steps:
  1. Edit ${ENV_FILE} with real Monnify, Brevo and APP_ORIGIN values, then:
       sudo systemctl restart omaha
  2. Open TCP 80 and 443 in the Oracle Cloud security list AND on the VM firewall.
  3. Create the PocketBase superuser:
       sudo -u ${DEPLOY_USER} ${APP_DIR}/pocketbase superuser upsert you@example.com 'a-strong-password' --dir=${APP_DIR}/pb_data
  4. Create an app admin in the PocketBase dashboard (Users -> role = admin).
  5. Check health: curl -fsS http://127.0.0.1:8090/api/health
EOF

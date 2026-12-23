#!/usr/bin/env bash
# One-time VPS setup for Silicious by smunch. Safe to run again.
# It only ADDS things for this site: it does not touch your other sites, n8n or existing nginx config.
#
# Run on the server as root (or with sudo), from the repo's deploy/ folder:
#   sudo bash setup-vps.sh "ssh-ed25519 AAAA... silicious-deploy"
# The argument is the PUBLIC deploy key (the private half goes into GitHub as VPS_SSH_KEY).
set -euo pipefail

PUBKEY="${1:-}"
DEPLOY_USER="${DEPLOY_USER:-deploy}"
WEBROOT=/var/www/siliciousbysmunch
HERE="$(cd "$(dirname "$0")" && pwd)"

[ "$(id -u)" = 0 ] || { echo "Please run with sudo."; exit 1; }
[ -n "$PUBKEY" ] || { echo "Usage: sudo bash setup-vps.sh \"<public deploy key>\""; exit 1; }

echo "1/5  Packages (nginx, rsync)"
command -v nginx >/dev/null || { apt-get update -y && apt-get install -y nginx; }
command -v rsync >/dev/null || { apt-get update -y && apt-get install -y rsync; }

echo "2/5  Deploy user: $DEPLOY_USER"
id "$DEPLOY_USER" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
AK="/home/$DEPLOY_USER/.ssh/authorized_keys"
touch "$AK"; grep -qxF "$PUBKEY" "$AK" || echo "$PUBKEY" >> "$AK"
chown "$DEPLOY_USER:$DEPLOY_USER" "$AK"; chmod 600 "$AK"

echo "3/5  Web folders in $WEBROOT"
install -d -m 755 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$WEBROOT/production" "$WEBROOT/staging"
for t in production staging; do
  [ -f "$WEBROOT/$t/index.html" ] || echo "<!doctype html><title>Silicious by smunch</title><p>Coming soon.</p>" > "$WEBROOT/$t/index.html"
  chown -R "$DEPLOY_USER:$DEPLOY_USER" "$WEBROOT/$t"
done

echo "4/5  TLS certificate"
install -d -m 750 /etc/ssl/siliciousbysmunch
if [ ! -s /etc/ssl/siliciousbysmunch/origin.pem ] || [ ! -s /etc/ssl/siliciousbysmunch/origin.key ]; then
  echo "     Missing the Cloudflare Origin Certificate. Save it as:"
  echo "       /etc/ssl/siliciousbysmunch/origin.pem   (certificate)"
  echo "       /etc/ssl/siliciousbysmunch/origin.key   (private key)"
  echo "     then run this script again. Stopping before nginx so nothing breaks."
  exit 2
fi
chmod 640 /etc/ssl/siliciousbysmunch/origin.key

echo "5/5  nginx site"
install -m 644 "$HERE/nginx/siliciousbysmunch-headers.conf" /etc/nginx/snippets/siliciousbysmunch-headers.conf
install -m 644 "$HERE/nginx/siliciousbysmunch-common.conf" /etc/nginx/snippets/siliciousbysmunch-common.conf
install -m 644 "$HERE/nginx/siliciousbysmunch.conf" /etc/nginx/sites-available/siliciousbysmunch.conf
ln -sf /etc/nginx/sites-available/siliciousbysmunch.conf /etc/nginx/sites-enabled/siliciousbysmunch.conf
if nginx -t; then
  systemctl reload nginx
  echo "Done. nginx reloaded."
else
  rm -f /etc/nginx/sites-enabled/siliciousbysmunch.conf
  echo "nginx config test failed; the new site was disabled again and nothing else changed."
  exit 1
fi

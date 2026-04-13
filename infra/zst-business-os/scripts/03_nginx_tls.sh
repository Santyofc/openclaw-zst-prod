#!/usr/bin/env bash
set -euo pipefail

if [ -z "${LETSENCRYPT_EMAIL:-}" ]; then
  echo "LETSENCRYPT_EMAIL is required"
  exit 1
fi

sudo cp /home/ubuntu/.openclaw/workspace/infra/zst-business-os/configs/nginx.zonasurtech.online.conf /etc/nginx/sites-available/zonasurtech.online
sudo ln -sf /etc/nginx/sites-available/zonasurtech.online /etc/nginx/sites-enabled/zonasurtech.online

# Optional: disable default sites
sudo rm -f /etc/nginx/sites-enabled/default || true
sudo rm -f /etc/nginx/sites-enabled/agent.zonasurtech.online || true

sudo nginx -t
sudo systemctl reload nginx

sudo certbot --nginx --non-interactive --agree-tos --redirect \
  -m "$LETSENCRYPT_EMAIL" \
  -d app.zonasurtech.online \
  -d api.zonasurtech.online \
  -d agent.zonasurtech.online

sudo nginx -t
sudo systemctl reload nginx

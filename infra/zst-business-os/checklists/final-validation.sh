#!/usr/bin/env bash
set -euo pipefail

echo "== OpenClaw =="
openclaw --version
jq '.gateway,.cron,.agents.list | length' ~/.openclaw/openclaw.json
systemctl --user is-active openclaw-gateway

echo "== Node/NPM =="
which node
which npm
node -v
npm -v

echo "== API routes =="
rg -n "@Controller\('agent'\)|actions/create_lead|actions/create_ticket|actions/create_invoice_draft|actions/validate_invoice|actions/issue_invoice|actions/run_health_check|@Get\('audit-log'\)" /home/ubuntu/.openclaw/workspace/apps/api/src/modules/agent-actions

echo "== Nginx =="
sudo nginx -t

echo "== Docker =="
docker --version
docker compose version || docker-compose --version

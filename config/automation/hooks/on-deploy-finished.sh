#!/usr/bin/env bash
set -euo pipefail

mkdir -p ~/.openclaw/logs
echo "[deploy-finished] $(date -Iseconds) payload=${1:-none}" >> ~/.openclaw/logs/hooks.log

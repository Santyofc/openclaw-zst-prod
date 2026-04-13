#!/usr/bin/env bash
set -euo pipefail

mkdir -p ~/.openclaw/logs
echo "[session-reset] $(date -Iseconds)" >> ~/.openclaw/logs/hooks.log

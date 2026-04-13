#!/usr/bin/env bash
set -euo pipefail

mkdir -p ~/.openclaw/logs
echo "[task-failed] $(date -Iseconds) payload=${1:-none}" >> ~/.openclaw/logs/hooks.log

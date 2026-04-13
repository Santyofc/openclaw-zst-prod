#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET_DIR="${HOME}/.openclaw/hooks"

mkdir -p "$TARGET_DIR"
cp "$ROOT_DIR"/config/automation/hooks/*.sh "$TARGET_DIR"/
chmod +x "$TARGET_DIR"/*.sh

echo "Installed hooks into $TARGET_DIR"

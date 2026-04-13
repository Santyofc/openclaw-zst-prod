#!/usr/bin/env bash
set -euo pipefail

STATE_DIR="${STATE_DIR:-$HOME/.openclaw}"
CFG="$STATE_DIR/openclaw.json"
BASE_WS="$STATE_DIR/workspaces/zona-sur-tech"

mkdir -p "$BASE_WS"/{zen,support,sales,billing,ops,dev}
for a in zen support sales billing ops dev; do
  mkdir -p "$STATE_DIR/agents/$a/agent"
  test -f "$BASE_WS/$a/AGENTS.md" || cat > "$BASE_WS/$a/AGENTS.md" <<AG
# Agent: $a
Never use direct DB access. Use NestJS wrappers only.
AG
  test -f "$BASE_WS/$a/SOUL.md" || echo "# SOUL - $a" > "$BASE_WS/$a/SOUL.md"
  test -f "$BASE_WS/$a/TOOLS.md" || echo "# TOOLS - $a" > "$BASE_WS/$a/TOOLS.md"
done

test -f "$BASE_WS/zen/USER.md" || cat > "$BASE_WS/zen/USER.md" <<'USR'
# USER - zen
Operator profile and escalation policy.
USR

cp "$CFG" "$CFG.bak-$(date +%F-%H%M%S)"

jq '
  .cron.enabled = true
  | .gateway.port = 18789
  | .gateway.mode = "local"
  | .gateway.bind = "lan"
  | .gateway.controlUi.enabled = true
  | .gateway.controlUi.allowedOrigins = ((.gateway.controlUi.allowedOrigins // []) + ["https://agent.zonasurtech.online"] | unique)
  | .agents.list = [
      {"id":"main"},
      {
        "id":"zen","name":"zen",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/zen",
        "agentDir":"/home/ubuntu/.openclaw/agents/zen/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","deny":["browser"],"exec":{"security":"deny"}},
        "subagents":{"allowAgents":["support","sales","billing","ops","dev"],"requireAgentId":true}
      },
      {
        "id":"support","name":"support",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/support",
        "agentDir":"/home/ubuntu/.openclaw/agents/support/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","exec":{"security":"deny"}}
      },
      {
        "id":"sales","name":"sales",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/sales",
        "agentDir":"/home/ubuntu/.openclaw/agents/sales/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","exec":{"security":"deny"}}
      },
      {
        "id":"billing","name":"billing",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/billing",
        "agentDir":"/home/ubuntu/.openclaw/agents/billing/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","exec":{"security":"deny"}}
      },
      {
        "id":"ops","name":"ops",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/ops",
        "agentDir":"/home/ubuntu/.openclaw/agents/ops/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","alsoAllow":["browser"],"exec":{"security":"deny"}}
      },
      {
        "id":"dev","name":"dev",
        "workspace":"/home/ubuntu/.openclaw/workspaces/zona-sur-tech/dev",
        "agentDir":"/home/ubuntu/.openclaw/agents/dev/agent",
        "model":"openai-codex/gpt-5.3-codex",
        "tools":{"profile":"full","exec":{"security":"full","ask":"always"}}
      }
    ]
' "$CFG" > /tmp/openclaw.zst.json
mv /tmp/openclaw.zst.json "$CFG"

openclaw config validate --json
systemctl --user restart openclaw-gateway
systemctl --user status openclaw-gateway --no-pager | sed -n '1,20p'

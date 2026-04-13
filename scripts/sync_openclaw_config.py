#!/usr/bin/env python3
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path.cwd()
AGENTS_DIR = ROOT / "agents"
PHASE_DIR = ROOT / "config" / "gateway"
CONFIG_FILE = PHASE_DIR / "openclaw.json"
OUTPUT_FILE = PHASE_DIR / "openclaw.generated.json"


def main() -> int:
    config = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    active_ids = None
    active_order: list[str] = []

    phase_name = ((config.get("agents") or {}).get("phase")) or ""
    if phase_name:
        phase_file = PHASE_DIR / f"{phase_name}.json"
        if phase_file.exists():
            phase = json.loads(phase_file.read_text(encoding="utf-8"))
            active_order = list(phase.get("activeAgents", []))
            active_ids = set(active_order)

    discovered: dict[str, dict] = {}
    for child in AGENTS_DIR.iterdir():
        if not child.is_dir():
            continue
        agent_file = child / "agent.json"
        if not agent_file.exists():
            continue
        agent = json.loads(agent_file.read_text(encoding="utf-8"))
        if active_ids and agent.get("id") not in active_ids:
            continue
        discovered[agent["id"]] = {"id": agent["id"], "skills": agent.get("skills", [])}

    result = []
    if active_order:
        for agent_id in active_order:
            if agent_id in discovered:
                result.append(discovered[agent_id])
    else:
        result = list(discovered.values())

    config.setdefault("agents", {})
    config["agents"]["list"] = result
    OUTPUT_FILE.write_text(f"{json.dumps(config, indent=2)}\n", encoding="utf-8")
    print(f"Generated {OUTPUT_FILE.relative_to(ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

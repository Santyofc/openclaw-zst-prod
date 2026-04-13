#!/usr/bin/env python3
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import sys

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = Path.cwd()
CRON_SCHEMA_PATH = ROOT / "scripts" / "schemas" / "cron.schema.json"

sys.path.insert(0, str(SCRIPT_DIR / "lib"))
from simple_schema_validator import validate_file_with_schema  # noqa: E402


def read_json(file_path: Path, errors: list[str]) -> dict[str, Any] | None:
    try:
        return json.loads(file_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{file_path.relative_to(ROOT).as_posix()}: invalid JSON ({exc})")
        return None


def collect_agent_ids(errors: list[str]) -> set[str]:
    ids: set[str] = set()
    for agent_file in (ROOT / "agents").rglob("agent.json"):
        agent = read_json(agent_file, errors)
        if isinstance(agent, dict) and isinstance(agent.get("id"), str):
            ids.add(agent["id"])
    return ids


def looks_like_cron_expression(schedule: Any) -> bool:
    return isinstance(schedule, str) and len(schedule.strip().split()) == 5


def validate_cron_file(
    file_path: Path, agent_ids: set[str], seen_ids: set[str], errors: list[str]
) -> None:
    cron = read_json(file_path, errors)
    if not cron:
        return

    rel = file_path.relative_to(ROOT).as_posix()
    for schema_error in validate_file_with_schema(ROOT, file_path, CRON_SCHEMA_PATH):
        errors.append(schema_error)

    required = [
        "id",
        "schedule",
        "owner",
        "agent",
        "prompt",
        "timeoutSeconds",
        "enabled",
        "notifyPolicy",
    ]
    for field in required:
        if cron.get(field) in (None, ""):
            errors.append(f"{rel}: missing {field}")

    cron_id = cron.get("id")
    if not isinstance(cron_id, str):
        errors.append(f"{rel}: id must be a string")
    elif cron_id in seen_ids:
        errors.append(f"{rel}: duplicate cron id {cron_id}")
    else:
        seen_ids.add(cron_id)

    if not looks_like_cron_expression(cron.get("schedule")):
        errors.append(f"{rel}: schedule must look like a 5-part cron expression")

    owner = cron.get("owner")
    if owner not in agent_ids:
        errors.append(f"{rel}: owner must reference an existing agent ({owner})")

    agent = cron.get("agent")
    if agent not in agent_ids:
        errors.append(f"{rel}: agent must reference an existing agent ({agent})")

    if not isinstance(cron.get("prompt"), str):
        errors.append(f"{rel}: prompt must be a string")

    timeout_seconds = cron.get("timeoutSeconds")
    if not isinstance(timeout_seconds, int) or timeout_seconds <= 0:
        errors.append(f"{rel}: timeoutSeconds must be a positive integer")

    if not isinstance(cron.get("enabled"), bool):
        errors.append(f"{rel}: enabled must be a boolean")

    if cron.get("notifyPolicy") not in {"silent", "channel"}:
        errors.append(f"{rel}: notifyPolicy must be silent or channel")


def main() -> int:
    errors: list[str] = []
    seen_ids: set[str] = set()
    agent_ids = collect_agent_ids(errors)

    for cron_file in (ROOT / "config" / "automation" / "cron").rglob("*.cron.json"):
        validate_cron_file(cron_file, agent_ids, seen_ids, errors)
    for cron_file in (ROOT / "agents").rglob("*.cron.json"):
        validate_cron_file(cron_file, agent_ids, seen_ids, errors)

    if errors:
        print("Cron validation failed:")
        for err in errors:
            print(f"- {err}")
        return 1

    print("Cron validation passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

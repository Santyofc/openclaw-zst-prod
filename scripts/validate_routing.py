#!/usr/bin/env python3
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path.cwd()
AGENTS_DIR = ROOT / "agents"
SKILLS_DIR = ROOT / "skills"


def read_json(file_path: Path, errors: list[str]) -> dict[str, Any] | None:
    try:
        return json.loads(file_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{file_path.relative_to(ROOT).as_posix()}: invalid JSON ({exc})")
        return None


def collect_agent_maps(errors: list[str]) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    all_agents: dict[str, dict[str, Any]] = {}
    top_level_agents: dict[str, dict[str, Any]] = {}

    def walk(current_dir: Path, relative_dir: str = "agents") -> None:
        for entry in current_dir.iterdir():
            if not entry.is_dir():
                continue
            rel_path = f"{relative_dir}/{entry.name}"
            agent_file = entry / "agent.json"
            if agent_file.exists():
                agent = read_json(agent_file, errors)
                if agent and isinstance(agent.get("id"), str):
                    meta = {"dir": entry, "rel_dir": rel_path, "agent": agent}
                    all_agents[agent["id"]] = meta
                    if relative_dir == "agents":
                        top_level_agents[agent["id"]] = meta
            walk(entry, rel_path)

    walk(AGENTS_DIR)
    return all_agents, top_level_agents


def collect_skills() -> set[str]:
    return {
        file.relative_to(SKILLS_DIR).as_posix().removesuffix(".md")
        for file in SKILLS_DIR.rglob("*.md")
    }


def main() -> int:
    errors: list[str] = []
    all_agents, top_level_agents = collect_agent_maps(errors)
    available_skills = collect_skills()

    routing = read_json(ROOT / "config" / "models" / "routing.json", errors) or {}
    session_defaults = read_json(ROOT / "config" / "session" / "defaults.json", errors) or {}
    subagent_allowlist = read_json(ROOT / "tools" / "allowlists" / "subagents.json", errors) or {}
    gateway_config = read_json(ROOT / "config" / "gateway" / "openclaw.json", errors) or {}

    phase_name = (((gateway_config.get("agents") or {}).get("phase")) or "")
    phase_config: dict[str, Any] | None = None
    if phase_name:
        phase_config = read_json(ROOT / "config" / "gateway" / f"{phase_name}.json", errors)

    active_gateway_agents = {
        agent.get("id")
        for agent in ((gateway_config.get("agents") or {}).get("list") or [])
        if isinstance(agent, dict)
    }
    active_phase_agents = set((phase_config or {}).get("activeAgents", []))
    active_phase_subagents = set((phase_config or {}).get("activeSubagents", []))

    for route_name, route in (routing.get("routes") or {}).items():
        agent_id = route.get("agent")
        subagent_id = route.get("subagent")
        if agent_id not in top_level_agents:
            errors.append(
                f"config/models/routing.json: route {route_name} references missing agent {agent_id}"
            )
            continue

        parent_agent = top_level_agents[agent_id]["agent"]
        parent_subagents = parent_agent.get("subagents", [])
        if not isinstance(parent_subagents, list) or subagent_id not in parent_subagents:
            errors.append(
                f"config/models/routing.json: route {route_name} references subagent {subagent_id} not declared by {agent_id}"
            )

        if subagent_id not in all_agents:
            errors.append(
                f"config/models/routing.json: route {route_name} references missing subagent {subagent_id}"
            )

        if agent_id not in active_gateway_agents:
            errors.append(
                f"config/models/routing.json: route {route_name} references inactive gateway agent {agent_id}"
            )

        if active_phase_agents and agent_id not in active_phase_agents:
            errors.append(
                f"config/models/routing.json: route {route_name} references inactive phase agent {agent_id}"
            )

        if active_phase_subagents and subagent_id not in active_phase_subagents:
            errors.append(
                f"config/models/routing.json: route {route_name} references inactive phase subagent {subagent_id}"
            )

    allow_agents = ((session_defaults.get("subagents") or {}).get("allowAgents")) or []
    for subagent_id in allow_agents:
        meta = all_agents.get(subagent_id)
        if not meta:
            errors.append(
                f"config/session/defaults.json: missing allowlisted subagent {subagent_id}"
            )
            continue
        if "/subagents/" not in meta["rel_dir"]:
            errors.append(f"config/session/defaults.json: {subagent_id} is not a subagent")

    for subagent_id in (subagent_allowlist.get("allowAgents") or []):
        meta = all_agents.get(subagent_id)
        if not meta:
            errors.append(
                f"tools/allowlists/subagents.json: missing allowlisted subagent {subagent_id}"
            )
            continue
        if "/subagents/" not in meta["rel_dir"]:
            errors.append(f"tools/allowlists/subagents.json: {subagent_id} is not a subagent")

    for skill in (((gateway_config.get("agents") or {}).get("defaults") or {}).get("skills") or []):
        if skill not in available_skills:
            errors.append(f"config/gateway/openclaw.json: missing default skill {skill}")

    for agent_ref in ((gateway_config.get("agents") or {}).get("list") or []):
        agent_id = agent_ref.get("id")
        if agent_id not in top_level_agents:
            errors.append(f"config/gateway/openclaw.json: missing listed agent {agent_id}")
            continue
        for skill in (agent_ref.get("skills") or []):
            if skill not in available_skills:
                errors.append(
                    f"config/gateway/openclaw.json: agent {agent_id} references missing skill {skill}"
                )

    if phase_config:
        for agent_id in active_phase_agents:
            if agent_id not in top_level_agents:
                errors.append(
                    f"config/gateway/{phase_name}.json: missing active agent {agent_id}"
                )
                continue
            if agent_id not in active_gateway_agents:
                errors.append(
                    f"config/gateway/{phase_name}.json: active agent {agent_id} is not enabled in openclaw.json"
                )

        for subagent_id in active_phase_subagents:
            meta = all_agents.get(subagent_id)
            if not meta:
                errors.append(
                    f"config/gateway/{phase_name}.json: missing active subagent {subagent_id}"
                )
                continue
            if "/subagents/" not in meta["rel_dir"]:
                errors.append(
                    f"config/gateway/{phase_name}.json: {subagent_id} is not a subagent"
                )

    if errors:
        print("Routing validation failed:")
        for err in errors:
            print(f"- {err}")
        return 1

    print("Routing validation passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

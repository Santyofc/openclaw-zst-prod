#!/usr/bin/env python3
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = Path.cwd()
AGENTS_DIR = ROOT / "agents"
TOOLS_PROFILES_DIR = ROOT / "tools" / "profiles"
SKILLS_DIR = ROOT / "skills"
AGENT_SCHEMA_PATH = ROOT / "scripts" / "schemas" / "agent.schema.json"

sys.path.insert(0, str(SCRIPT_DIR / "lib"))
from simple_schema_validator import validate_file_with_schema  # noqa: E402


def read_json(file_path: Path, errors: list[str]) -> dict[str, Any] | None:
    try:
        return json.loads(file_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{file_path.relative_to(ROOT).as_posix()}: invalid JSON ({exc})")
        return None


def collect_skills() -> set[str]:
    return {
        file.relative_to(SKILLS_DIR).as_posix().removesuffix(".md")
        for file in SKILLS_DIR.rglob("*.md")
    }


def collect_tool_profiles() -> set[str]:
    return {file.stem for file in TOOLS_PROFILES_DIR.glob("*.json")}


def collect_agents(errors: list[str]) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    all_agents: dict[str, dict[str, Any]] = {}
    top_level_agents: dict[str, dict[str, Any]] = {}

    def walk(directory: Path, relative_dir: str = "agents") -> None:
        for child in directory.iterdir():
            if not child.is_dir():
                continue
            rel_path = f"{relative_dir}/{child.name}"
            agent_file = child / "agent.json"
            if agent_file.exists():
                agent = read_json(agent_file, errors)
                if agent and isinstance(agent.get("id"), str):
                    meta = {"dir": child, "rel_dir": rel_path, "agent": agent}
                    all_agents[agent["id"]] = meta
                    if relative_dir == "agents":
                        top_level_agents[agent["id"]] = meta
            walk(child, rel_path)

    walk(AGENTS_DIR)
    return all_agents, top_level_agents


def validate_skills(rel_agent_file: str, skills: Any, available_skills: set[str], errors: list[str]) -> None:
    if skills is None:
        return
    if not isinstance(skills, list):
        errors.append(f"{rel_agent_file}: skills must be an array")
        return
    for skill in skills:
        if not isinstance(skill, str) or not skill:
            errors.append(f"{rel_agent_file}: skills must contain non-empty strings")
            continue
        if skill not in available_skills:
            errors.append(f"{rel_agent_file}: missing referenced skill {skill}")


def validate_agent_dir(
    dir_path: Path,
    all_agents: dict[str, dict[str, Any]],
    available_skills: set[str],
    available_tool_profiles: set[str],
    errors: list[str],
) -> None:
    agent_file = dir_path / "agent.json"
    if not agent_file.exists():
        return

    agent = read_json(agent_file, errors)
    if not agent:
        return

    rel_agent_file = agent_file.relative_to(ROOT).as_posix()
    for schema_error in validate_file_with_schema(ROOT, agent_file, AGENT_SCHEMA_PATH):
        errors.append(schema_error)

    for field in ("id", "role", "model", "allowedToolsProfile"):
        if not agent.get(field):
            errors.append(f"{rel_agent_file}: missing {field}")

    if agent.get("id") and agent.get("id") != dir_path.name:
        errors.append(f"{rel_agent_file}: id must match folder name ({dir_path.name})")

    allowed_profile = agent.get("allowedToolsProfile")
    if isinstance(allowed_profile, str) and allowed_profile not in available_tool_profiles:
        errors.append(f"{rel_agent_file}: unknown allowedToolsProfile {allowed_profile}")

    validate_skills(rel_agent_file, agent.get("skills"), available_skills, errors)

    subagents = agent.get("subagents")
    if subagents is not None and not isinstance(subagents, list):
        errors.append(f"{rel_agent_file}: subagents must be an array")

    prompt_file = dir_path / "prompt.md"
    if not prompt_file.exists():
        errors.append(f"{rel_agent_file}: missing prompt.md")

    tools_file = dir_path / "tools.json"
    if tools_file.exists():
        tools_config = read_json(tools_file, errors)
        if tools_config and tools_config.get("profile") != allowed_profile:
            rel_tools_file = tools_file.relative_to(ROOT).as_posix()
            errors.append(
                f"{rel_tools_file}: profile must match allowedToolsProfile {allowed_profile}"
            )

    memory_file_name = agent.get("memoryFile")
    if isinstance(memory_file_name, str):
        memory_file = dir_path / memory_file_name
        if not memory_file.exists():
            errors.append(f"{rel_agent_file}: missing memory file {memory_file_name}")

    if isinstance(subagents, list):
        for subagent_id in subagents:
            if not isinstance(subagent_id, str) or not subagent_id:
                errors.append(f"{rel_agent_file}: subagents must contain non-empty strings")
                continue
            subagent_dir = dir_path / "subagents" / subagent_id
            if not subagent_dir.exists():
                errors.append(f"{rel_agent_file}: missing subagent directory {subagent_id}")
                continue
            if subagent_id not in all_agents:
                errors.append(f"{rel_agent_file}: subagent {subagent_id} is missing agent.json")


def main() -> int:
    errors: list[str] = []
    available_skills = collect_skills()
    available_tool_profiles = collect_tool_profiles()
    all_agents, _ = collect_agents(errors)

    for directory in [path for path in AGENTS_DIR.rglob("*") if path.is_dir()]:
        validate_agent_dir(
            directory,
            all_agents,
            available_skills,
            available_tool_profiles,
            errors,
        )

    if errors:
        print("Agent validation failed:")
        for err in errors:
            print(f"- {err}")
        return 1

    print("Agent validation passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path.cwd()


def run(script: str, capture_output: bool = False) -> tuple[int, str]:
    cmd = [sys.executable, str(ROOT / "scripts" / script)]
    result = subprocess.run(cmd, cwd=ROOT, capture_output=capture_output, text=True)
    return result.returncode, result.stdout if capture_output else ""


def main() -> int:
    for script in ["validate_agents.py", "validate_routing.py", "validate_cron_configs.py"]:
        code, _ = run(script)
        if code != 0:
            return code

    code, output = run("build_cron_bundle.py", capture_output=True)
    if code != 0:
        return code

    # Ensure bundle is valid JSON and has a cronJobs array.
    payload = json.loads(output)
    if not isinstance(payload.get("cronJobs"), list):
        print("Doctor checks failed: cronJobs is missing or invalid.")
        return 1

    print("Doctor checks passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

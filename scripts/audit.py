#!/usr/bin/env python3
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path.cwd()


def run(script: str) -> int:
    cmd = [sys.executable, str(ROOT / "scripts" / script)]
    return subprocess.run(cmd, cwd=ROOT).returncode


def main() -> int:
    scripts = ["validate_agents.py", "validate_routing.py", "validate_cron_configs.py"]
    for script in scripts:
        code = run(script)
        if code != 0:
            return code
    print("Audit finished.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

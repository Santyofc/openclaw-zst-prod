#!/usr/bin/env python3
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path.cwd()
SEARCH_ROOTS = [
    ROOT / "config" / "automation" / "cron",
    ROOT / "agents",
]


def main() -> int:
    bundle = []
    for search_root in SEARCH_ROOTS:
        for cron_file in search_root.rglob("*.cron.json"):
            bundle.append(json.loads(cron_file.read_text(encoding="utf-8")))

    print(json.dumps({"cronJobs": bundle}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

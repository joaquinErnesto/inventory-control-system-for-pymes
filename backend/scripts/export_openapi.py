"""Export the FastAPI OpenAPI document used by the frontend contract tests.

The committed snapshot is what `tests/contract/` reads, so it must be
regenerated whenever a route, payload or response schema changes:

    python scripts/export_openapi.py

`--check` compares the generated document with the committed file and exits
with status 1 when they differ; the backend test suite runs the same check.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402

TARGET = BACKEND_DIR / "openapi.json"


def render() -> str:
    document = app.openapi()

    return json.dumps(document, indent=2, ensure_ascii=False) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="fail when the committed snapshot is out of date",
    )
    args = parser.parse_args()

    contents = render()

    if args.check:
        if not TARGET.exists():
            print(f"Missing OpenAPI snapshot: {TARGET}")
            return 1

        if TARGET.read_text(encoding="utf-8") != contents:
            print("OpenAPI snapshot is out of date. Run: python scripts/export_openapi.py")
            return 1

        print(f"OpenAPI snapshot is current ({settings.API_PREFIX}).")
        return 0

    TARGET.write_text(contents, encoding="utf-8")
    print(f"Wrote {TARGET} ({len(app.openapi()['paths'])} paths).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

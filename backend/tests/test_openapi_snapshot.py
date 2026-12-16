"""Keep the committed OpenAPI snapshot in sync with the application.

`application/backend/openapi.json` is the document the frontend contract test
reads (`SA-14`). Regenerate it with:

    python scripts/export_openapi.py
"""

from __future__ import annotations

import json

from app.main import app


def test_openapi_snapshot_is_current() -> None:
    from scripts.export_openapi import TARGET, render

    assert TARGET.exists(), (
        "Missing openapi.json. Run: python scripts/export_openapi.py"
    )

    committed = json.loads(TARGET.read_text(encoding="utf-8"))

    assert committed == json.loads(render()), (
        "openapi.json is out of date. Run: python scripts/export_openapi.py"
    )

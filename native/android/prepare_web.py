#!/usr/bin/env python3
"""Android: package the canonical shared application, without transformations."""
from pathlib import Path
import runpy
import sys
HERE = Path(__file__).resolve().parent
target = Path(sys.argv[1]).resolve()
expected = (HERE / "app" / "build" / "generated" / "hudAssets").resolve()
if target != expected:
    raise SystemExit("Refusing to replace anything outside the Android generated assets directory")
shared = runpy.run_path(str(HERE.parents[1] / "scripts" / "native-web-bundle.py"))
shared["prepare"](target)

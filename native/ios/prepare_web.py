#!/usr/bin/env python3
"""iOS: package the canonical shared application, without transformations."""
from pathlib import Path
import runpy
HERE = Path(__file__).resolve().parent
shared = runpy.run_path(str(HERE.parents[1] / "scripts" / "native-web-bundle.py"))
def prepare():
    shared["prepare"](HERE / "Web", preserve=("README.txt",))
if __name__ == "__main__":
    prepare()

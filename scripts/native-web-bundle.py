#!/usr/bin/env python3
"""One canonical offline application bundle for Windows, Android and iOS QA.

Only the platform launchers decide the output location. No editable copies of
the application or platform-specific HTML/JS transformations are permitted.
"""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import argparse
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
DIRECTORIES = ("core", "editor", "live", "config")
FILES = ("index.html", "v03.html", "v03-ble-test.html", "README.md",
         "privacy.html", "privacy-en.html", "terms.html", "terms-en.html")
MANIFEST = "bundle-manifest.json"

def sources():
    files = [p for folder in DIRECTORIES for p in (ROOT / folder).rglob("*") if p.is_file()]
    files += [ROOT / name for name in FILES]
    return {p.relative_to(ROOT).as_posix(): p for p in sorted(files)}

def canonical_manifest():
    return {name: sha256(p.read_bytes()).hexdigest() for name, p in sources().items()}

def prepare(target, preserve=()):
    target = Path(target).resolve()
    if target == ROOT or target in ROOT.parents or not target.is_relative_to(ROOT / "native"):
        raise SystemExit("Refusing to replace resources outside native generated outputs")
    target.mkdir(parents=True, exist_ok=True)
    for child in target.iterdir():
        if child.name in preserve:
            continue
        if child.is_dir():
            shutil.rmtree(child)
        else:
            child.unlink()
    for name, source in sources().items():
        destination = target / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    (target / MANIFEST).write_text(json.dumps(canonical_manifest(), indent=2) + "\n", encoding="utf-8")
    verify_directory(target, preserve=preserve)

def verify(read, names, preserve=()):
    expected = canonical_manifest()
    manifest = json.loads(read(MANIFEST))
    if manifest != expected:
        raise SystemExit("Packaged manifest differs from canonical root")
    missing = set(expected) - set(names)
    unexpected = set(names) - set(expected) - {MANIFEST} - set(preserve)
    if missing or unexpected:
        raise SystemExit(f"Packaged resources differ: missing={sorted(missing)}, extra={sorted(unexpected)}")
    for name, digest in expected.items():
        if sha256(read(name)).hexdigest() != digest:
            raise SystemExit("Packaged resource differs from canonical root: " + name)
    print(f"Verified {len(expected)} byte-identical canonical web resources")

def verify_directory(target, preserve=()):
    target = Path(target)
    verify(lambda name: (target / name).read_bytes(),
           [p.relative_to(target).as_posix() for p in target.rglob("*") if p.is_file()],
           preserve)

def verify_archive(archive, prefix, preserve=()):
    with ZipFile(archive) as bundle:
        names = [name[len(prefix):] for name in bundle.namelist()
                 if name.startswith(prefix) and not name.endswith("/")]
        verify(lambda name: bundle.read(prefix + name), names, preserve)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["directory", "apk", "ipa"])
    parser.add_argument("path", type=Path)
    args = parser.parse_args()
    if args.mode == "directory":
        verify_directory(args.path, preserve=("README.txt",))
    else:
        prefix = "assets/" if args.mode == "apk" else "Payload/MIDIHUD.app/Web/"
        verify_archive(args.path, prefix, preserve=("README.txt",) if args.mode == "ipa" else ())

#!/usr/bin/env python3
"""Build the release zip from the version in manifest.json.

Cross-platform replacement for the old package.sh (no zip binary or
python3 alias required). Usage: python package.py [output_dir]
"""

import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main():
    version = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))["version"]
    out_dir = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT
    out = out_dir / f"liberate-v{version}.zip"
    if out.exists():
        out.unlink()

    count = 0
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.write(ROOT / "manifest.json", "manifest.json")
        count += 1
        for part in ("src", "icons"):
            for path in sorted((ROOT / part).rglob("*")):
                if path.is_file():
                    z.write(path, path.relative_to(ROOT).as_posix())
                    count += 1

    with zipfile.ZipFile(out) as z:
        bad = z.testzip()
        if bad is not None:
            raise SystemExit(f"corrupt zip entry: {bad}")

    print(f"created {out} ({out.stat().st_size / 1024:.1f} KiB, {count} files, version {version})")


if __name__ == "__main__":
    main()

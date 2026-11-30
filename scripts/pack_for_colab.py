#!/usr/bin/env python3
"""
Package the Bhopal 1984 Remotion 3D project for Google Colab GPU rendering.
Outputs done/bhopal_colab_bundle.zip with Linux-compatible forward slashes.
"""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_ZIP = ROOT / "done" / "bhopal_colab_bundle.zip"

EXCLUDE_DIRS = {
    "node_modules",
    ".venv",
    ".git",
    "__pycache__",
    ".cache",
    ".remotion",
    "dist",
    "build",
}
EXCLUDE_SUFFIXES = {".mp4", ".pyc", ".pyo"}


def should_skip(rel_path: Path) -> bool:
    if any(part in EXCLUDE_DIRS for part in rel_path.parts):
        return True
    if rel_path.suffix.lower() in EXCLUDE_SUFFIXES:
        return True
    return False


def main() -> None:
    OUT_ZIP.parent.mkdir(parents=True, exist_ok=True)
    files_to_pack: list[Path] = []

    for folder_name in ("video-app", "scripts"):
        folder = ROOT / folder_name
        if not folder.exists():
            raise FileNotFoundError(f"Missing required directory: {folder}")
        for p in sorted(folder.rglob("*")):
            if p.is_file():
                rel = p.relative_to(ROOT)
                if not should_skip(rel):
                    files_to_pack.append(p)

    for raw_file in ("raw/audio_final_mix.wav", "raw/vo_master.wav", "raw/captions.ass"):
        p = ROOT / raw_file
        if not p.exists() or p.stat().st_size == 0:
            raise FileNotFoundError(f"Missing or empty required raw asset: {p}")
        files_to_pack.append(p)

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for p in files_to_pack:
            arcname = p.relative_to(ROOT).as_posix()
            zf.write(p, arcname=arcname)

    size_mb = OUT_ZIP.stat().st_size / (1024 * 1024)
    print(f"[pack_for_colab] Wrote {OUT_ZIP} | {len(files_to_pack)} files | {size_mb:.2f} MB")


if __name__ == "__main__":
    main()

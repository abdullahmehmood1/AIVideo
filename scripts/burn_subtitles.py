#!/usr/bin/env python3
"""
Step 3: Generate bold 1-2 word centered .ass captions matching the reference style
(Fontsize=74, thick black outline, MarginV=520 at Y~70%, active-word #F59E0B highlight).
"""

import argparse
import json
import re
import subprocess
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw"
DATA_DIR = ROOT / "video-app" / "src" / "data"
FONTS_DIR = ROOT / "video-app" / "public" / "fonts"

ASS_HEADER = """[Script Info]
Title: Bhopal 1984 Short (47s)
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Montserrat ExtraBold,74,&H00FFFFFF,&H000B9EF5,&H00000000,&HAA000000,1,0,0,0,100,100,1.0,0,1,4.5,2,2,80,120,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    cs = int(round((s - int(s)) * 100))
    si = int(s)
    if cs >= 100:
        cs = 0
        si += 1
    return f"{h}:{m:02d}:{si:02d}.{cs:02d}"


def clean_word(w: str) -> str:
    t = w.strip()
    t = re.sub(r"\bVopal\b", "BHOPAL", t, flags=re.IGNORECASE)
    t = re.sub(r"\bBhopal\b", "BHOPAL", t, flags=re.IGNORECASE)
    t = t.replace(".s.", "S")
    return t.upper()


def build_chunks(words: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    chunks: list[list[dict[str, Any]]] = []
    cur: list[dict[str, Any]] = []

    for i, w in enumerate(words):
        cur.append(w)
        raw_txt = w["word"].strip()
        has_punct = any(raw_txt.endswith(p) for p in (".", ",", "!", "?", ";", ":", "—"))
        next_gap = (words[i + 1]["start"] - w["end"]) if i + 1 < len(words) else 1.0

        # Bold 1-2 words per chunk like the reference shorts
        if len(cur) >= 2 or has_punct or next_gap > 0.22:
            chunks.append(cur)
            cur = []

    if cur:
        chunks.append(cur)
    return chunks


def generate_ass(timings_path: Path, out_ass: Path) -> int:
    data = json.loads(timings_path.read_text(encoding="utf-8"))
    chunks = build_chunks(data.get("words", []))
    events: list[tuple[float, float, str]] = []

    for ch in chunks:
        cleaned = [clean_word(x["word"]) for x in ch]
        for idx, w in enumerate(ch):
            st = w["start"]
            en = ch[idx + 1]["start"] if idx + 1 < len(ch) else max(w["end"], w["start"] + 0.16)
            if en <= st:
                en = st + 0.12
            parts = []
            for j, txt in enumerate(cleaned):
                if not txt:
                    continue
                if j == idx:
                    parts.append(r"{\1c&H000B9EF5&}" + txt + r"{\1c&H00FFFFFF&}")
                else:
                    parts.append(txt)
            events.append((st, en, " ".join(parts)))

    for i in range(len(events) - 1):
        if events[i][1] > events[i + 1][0]:
            events[i] = (events[i][0], events[i + 1][0], events[i][2])

    lines = [ASS_HEADER.rstrip()]
    for st, en, txt in events:
        if en > st and txt.strip():
            lines.append(f"Dialogue: 0,{fmt_ass_time(st)},{fmt_ass_time(en)},Default,,0,0,0,,{txt}")

    out_ass.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(events)


def escape_ffmpeg_path(p: Path) -> str:
    return p.resolve().as_posix().replace(":", r"\:")


def burn_onto_image(img_in: Path, ass_path: Path, timestamp_s: float, img_out: Path) -> None:
    img_out.parent.mkdir(parents=True, exist_ok=True)
    ass_esc = escape_ffmpeg_path(ass_path)
    fonts_esc = escape_ffmpeg_path(FONTS_DIR)
    cmd = [
        "ffmpeg", "-hide_banner", "-y",
        "-loop", "1", "-t", f"{timestamp_s + 0.2:.3f}", "-i", str(img_in),
        "-vf", f"scale=1080:1920,ass='{ass_esc}':fontsdir='{fonts_esc}',scale=540:960",
        "-ss", f"{timestamp_s:.3f}",
        "-frames:v", "1",
        str(img_out),
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--timings", type=Path, default=DATA_DIR / "timings.json")
    parser.add_argument("--out-ass", type=Path, default=RAW_DIR / "captions.ass")
    parser.add_argument("--burn-image", nargs=3, metavar=("IMG_IN", "TIMESTAMP_S", "IMG_OUT"))
    args = parser.parse_args()

    count = generate_ass(args.timings, args.out_ass)
    print(f"[burn_subtitles] Wrote {args.out_ass} ({count} active-word events)")

    if args.burn_image:
        iin, ts_s, iout = Path(args.burn_image[0]), float(args.burn_image[1]), Path(args.burn_image[2])
        burn_onto_image(iin, args.out_ass, ts_s, iout)
        print(f"[burn_subtitles] Burned QA image -> {iout}")


if __name__ == "__main__":
    main()

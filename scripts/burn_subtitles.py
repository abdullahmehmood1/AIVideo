#!/usr/bin/env python3
"""
Phase 4: Generate styled .ass captions from timings.json and burn via FFmpeg libass.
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
Title: Bhopal 1984 Documentary Short
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Montserrat ExtraBold,64,&H00F5F5F5,&H000000FF,&H00000000,&H99000000,1,0,0,0,100,100,1.5,0,1,2.5,3,2,80,150,450,1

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


def build_chunks(words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    chunks: list[dict[str, Any]] = []
    cur: list[dict[str, Any]] = []

    for i, w in enumerate(words):
        cur.append(w)
        raw_txt = w["word"].strip()
        has_punct = any(raw_txt.endswith(p) for p in (".", ",", "!", "?", ";", ":", "—"))
        next_gap = (words[i + 1]["start"] - w["end"]) if i + 1 < len(words) else 1.0

        if len(cur) >= 3 or (len(cur) >= 2 and (has_punct or next_gap > 0.22)) or next_gap > 0.35:
            text = " ".join(clean_word(x["word"]) for x in cur)
            text = re.sub(r"\s+", " ", text).strip()
            if text:
                chunks.append({
                    "start": cur[0]["start"],
                    "end": max(cur[-1]["end"], cur[0]["start"] + 0.18),
                    "text": text,
                })
            cur = []

    if cur:
        text = " ".join(clean_word(x["word"]) for x in cur).strip()
        if text:
            chunks.append({
                "start": cur[0]["start"],
                "end": max(cur[-1]["end"], cur[0]["start"] + 0.18),
                "text": text,
            })

    # Prevent tiny overlaps between consecutive lines
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i + 1]["start"]:
            chunks[i]["end"] = chunks[i + 1]["start"]
    return chunks


def generate_ass(timings_path: Path, out_ass: Path) -> int:
    data = json.loads(timings_path.read_text(encoding="utf-8"))
    chunks = build_chunks(data.get("words", []))
    lines = [ASS_HEADER.rstrip()]
    for ch in chunks:
        st = fmt_ass_time(ch["start"])
        en = fmt_ass_time(ch["end"])
        lines.append(f"Dialogue: 0,{st},{en},Default,,0,0,0,,{ch['text']}")
    out_ass.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(chunks)


def escape_ffmpeg_path(p: Path) -> str:
    # Escape backslashes and colons for FFmpeg filtergraph on Windows/Linux
    s = p.resolve().as_posix()
    return s.replace(":", r"\:")


def burn_onto_video(video_in: Path, audio_in: Path, ass_path: Path, video_out: Path) -> None:
    video_out.parent.mkdir(parents=True, exist_ok=True)
    ass_esc = escape_ffmpeg_path(ass_path)
    fonts_esc = escape_ffmpeg_path(FONTS_DIR)
    vf = f"ass='{ass_esc}':fontsdir='{fonts_esc}'"
    cmd = [
        "ffmpeg", "-hide_banner", "-y",
        "-i", str(video_in),
        "-i", str(audio_in),
        "-vf", vf,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264",
        "-crf", "17",
        "-preset", "slow",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        str(video_out),
    ]
    subprocess.run(cmd, check=True)


def burn_onto_image(img_in: Path, ass_path: Path, timestamp_s: float, img_out: Path) -> None:
    """Burn a single frame's .ass caption onto a 540x960 or 1080x1920 PNG for QA."""
    img_out.parent.mkdir(parents=True, exist_ok=True)
    ass_esc = escape_ffmpeg_path(ass_path)
    fonts_esc = escape_ffmpeg_path(FONTS_DIR)
    # Render on 1080x1920 virtual canvas then scale to input image dimensions
    cmd = [
        "ffmpeg", "-hide_banner", "-y",
        "-f", "lavfi", "-i", f"color=c=black@0.0:s=1080x1920:d=1,format=rgba",
        "-ss", f"{timestamp_s:.3f}",
        "-i", str(img_in),
        "-filter_complex",
        f"[0:v]setpts=PTS+{timestamp_s:.3f}/TB,ass='{ass_esc}':fontsdir='{fonts_esc}',scale=iw*0.5:ih*0.5[sub];[1:v][sub]overlay=0:0:shortest=1[out]",
        "-map", "[out]",
        "-frames:v", "1",
        str(img_out),
    ]
    # Simpler & cleaner: scale img_in to 1080x1920, apply ass at timestamp via -ss on a 1-sec video?
    # Even simpler: create a 1-frame video at timestamp_s by seeking a color source, or generate a 1-line QA ass at t=0..1!
    cmd_simple = [
        "ffmpeg", "-hide_banner", "-y",
        "-loop", "1", "-t", f"{timestamp_s + 0.2:.3f}", "-i", str(img_in),
        "-vf", f"scale=1080:1920,ass='{ass_esc}':fontsdir='{fonts_esc}',scale=540:960",
        "-ss", f"{timestamp_s:.3f}",
        "-frames:v", "1",
        str(img_out),
    ]
    subprocess.run(cmd_simple, check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate captions.ass and burn via FFmpeg libass")
    parser.add_argument("--timings", type=Path, default=DATA_DIR / "timings.json")
    parser.add_argument("--out-ass", type=Path, default=RAW_DIR / "captions.ass")
    parser.add_argument("--burn-video", nargs=3, metavar=("VIDEO_IN", "AUDIO_IN", "VIDEO_OUT"))
    parser.add_argument("--burn-image", nargs=3, metavar=("IMG_IN", "TIMESTAMP_S", "IMG_OUT"))
    args = parser.parse_args()

    count = generate_ass(args.timings, args.out_ass)
    print(f"[burn_subtitles] Wrote {args.out_ass} ({count} caption chunks)")

    if args.burn_video:
        vin, ain, vout = [Path(x) for x in args.burn_video]
        burn_onto_video(vin, ain, args.out_ass, vout)
        print(f"[burn_subtitles] Burned video -> {vout}")

    if args.burn_image:
        iin, ts_s, iout = Path(args.burn_image[0]), float(args.burn_image[1]), Path(args.burn_image[2])
        burn_onto_image(iin, args.out_ass, ts_s, iout)
        print(f"[burn_subtitles] Burned QA image -> {iout}")


if __name__ == "__main__":
    main()

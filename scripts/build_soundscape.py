#!/usr/bin/env python3
"""
Phase 2B: Procedural Documentary Score, Beat-Synced SFX, and Sidechain Mix.

Reads video-app/src/data/scenes.json, video-app/src/data/timings.json, and raw/vo_master.wav.
Outputs raw/bed_raw.wav (-25 to -28 LUFS) and raw/audio_final_mix.wav (VO -14 LUFS, zero clipping).
"""

import json
import re
import subprocess
import wave
from pathlib import Path
from typing import Any

import numpy as np
from scipy.signal import butter, filtfilt

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw"
DATA_DIR = ROOT / "video-app" / "src" / "data"
SAMPLE_RATE = 48000


def run_ffmpeg(args: list[str], capture: bool = False) -> subprocess.CompletedProcess:
    cmd = ["ffmpeg", "-hide_banner", "-y", *args]
    return subprocess.run(
        cmd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
        stderr=subprocess.PIPE if capture else subprocess.DEVNULL,
    )


def measure_loudness(wav_path: Path) -> dict[str, float]:
    res = run_ffmpeg([
        "-i", str(wav_path),
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
        "-f", "null", "-",
    ], capture=True)
    m = re.search(r"\{[\s\S]*\}", res.stderr)
    if not m:
        return {"i": 0.0, "tp": 0.0, "lra": 0.0}
    d = json.loads(m.group(0))
    return {
        "i": float(d["input_i"]),
        "tp": float(d["input_tp"]),
        "lra": float(d["input_lra"]),
    }


def lowpass(sig: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, cutoff / (0.5 * SAMPLE_RATE), btype="low")
    return filtfilt(b, a, sig).astype(np.float32)


def bandpass(sig: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, [low / (0.5 * SAMPLE_RATE), high / (0.5 * SAMPLE_RATE)], btype="band")
    return filtfilt(b, a, sig).astype(np.float32)


def add_sfx(buf: np.ndarray, start_s: float, sfx: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    """Add mono SFX into stereo buffer (N, 2) with optional stereo pan (-1..1)."""
    idx = max(0, int(start_s * SAMPLE_RATE))
    end = min(len(buf), idx + len(sfx))
    if end <= idx:
        return
    chunk = sfx[: end - idx] * gain
    left_g = np.sqrt(0.5 * (1.0 - pan))
    right_g = np.sqrt(0.5 * (1.0 + pan))
    buf[idx:end, 0] += chunk * left_g
    buf[idx:end, 1] += chunk * right_g


def make_paper_flick(rng: np.random.Generator) -> np.ndarray:
    dur = 0.18
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    env = np.exp(-t * 28.0) * (1.0 - np.exp(-t * 250.0))
    return bandpass(noise * env, 900, 4200) * 0.55


def make_digital_beep(freq: float = 1320.0, dur: float = 0.16) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    env = np.sin(np.pi * t / dur) ** 0.5
    return (np.sin(2 * np.pi * freq * t) * env * 0.25).astype(np.float32)


def make_water_rush(rng: np.random.Generator, dur: float = 2.6) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    env = np.sin(np.pi * t / dur) ** 1.3
    rush = bandpass(noise, 260, 1400) * env * 0.35
    rumble = lowpass(noise, 140) * env * 0.45
    return (rush + rumble).astype(np.float32)


def make_clock_tick() -> np.ndarray:
    dur = 0.06
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    click = np.sin(2 * np.pi * 1650 * t) * np.exp(-t * 95.0)
    body = np.sin(2 * np.pi * 240 * t) * np.exp(-t * 60.0)
    return (click * 0.3 + body * 0.2).astype(np.float32)


def make_concrete_crack(rng: np.random.Generator) -> np.ndarray:
    dur = 0.85
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    snap = bandpass(noise, 600, 3800) * np.exp(-t * 22.0) * 0.7
    thud = np.sin(2 * np.pi * (95.0 * np.exp(-t * 3.0) + 38.0) * t) * np.exp(-t * 5.0) * 0.85
    return (snap + thud).astype(np.float32)


def make_switch_clunk(rng: np.random.Generator) -> np.ndarray:
    dur = 0.22
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    metal = np.sin(2 * np.pi * 420 * t) * np.exp(-t * 45.0) * 0.35
    thump = np.sin(2 * np.pi * 92 * t) * np.exp(-t * 28.0) * 0.65
    grit = bandpass(rng.standard_normal(len(t)).astype(np.float32), 500, 2200) * np.exp(-t * 50.0) * 0.3
    return (metal + thump + grit).astype(np.float32)


def make_valve_hiss(rng: np.random.Generator, dur: float = 2.4) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    env = np.exp(-t * 1.1) * (1.0 - np.exp(-t * 25.0))
    return bandpass(noise, 1800, 6500) * env * 0.35


def make_distant_siren(dur: float = 2.8) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    freq = 510.0 + 130.0 * np.sin(2 * np.pi * 1.15 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    siren = np.sin(phase).astype(np.float32)
    siren = lowpass(siren, 950)
    fade_in = np.minimum(1.0, t / 0.35)
    # Abrupt cut at the end
    fade_out = np.where(t > dur - 0.04, np.maximum(0.0, (dur - t) / 0.04), 1.0)
    return (siren * fade_in * fade_out * 0.22).astype(np.float32)


def make_sub_boom() -> np.ndarray:
    dur = 2.2
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    freq = 68.0 * np.exp(-t * 2.2) + 34.0
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    return (np.sin(phase) * np.exp(-t * 1.8) * 0.95).astype(np.float32)


def find_word_time(words: list[dict[str, Any]], target: str, start_after: float = 0.0, fallback: float = 0.0) -> float:
    t_low = target.lower()
    for w in words:
        if w["start"] >= start_after and t_low in w["word"].lower():
            return float(w["start"])
    return fallback


def synthesize_bed(scenes: dict[str, Any], timings: dict[str, Any], total_samples: int) -> np.ndarray:
    rng = np.random.default_rng(1984)
    t = np.linspace(0, total_samples / SAMPLE_RATE, total_samples, endpoint=False, dtype=np.float32)
    acts = {a["id"]: a for a in scenes["acts"]}
    words = timings.get("words", [])

    # 1. Sub-bass tension drone (55Hz -> 110Hz) rising through Act 6, fading in Act 7-8
    act6_end = acts["act6"]["endTime"]
    act7_start = acts["act7"]["startTime"]
    tension = np.clip(t / max(act6_end, 1.0), 0.0, 1.0)
    drone_env = np.where(t < act7_start, 0.35 + 0.55 * tension, np.maximum(0.15, 0.9 * np.exp(-(t - act7_start) * 0.15)))
    pulse = 0.65 + 0.35 * np.sin(2 * np.pi * (0.45 + 0.55 * tension) * t)
    sub = (
        0.55 * np.sin(2 * np.pi * 55.0 * t)
        + 0.25 * np.sin(2 * np.pi * 82.41 * t) * (0.3 + 0.7 * tension)
        + 0.18 * np.sin(2 * np.pi * 110.0 * t) * tension
    )
    drone_mono = (sub * drone_env * pulse * 0.28).astype(np.float32)

    # 2. Melancholic minor-key pad in Acts 7 & 8 (D minor: D3=146.83, F3=174.61, A3=220.0, C4=261.63)
    pad_env = np.clip((t - (act7_start - 0.5)) / 2.5, 0.0, 1.0)
    # Gentle fade-out at very end
    total_dur = total_samples / SAMPLE_RATE
    pad_env *= np.clip((total_dur - t) / 2.5, 0.0, 1.0)
    pad_raw = (
        0.40 * np.sin(2 * np.pi * 146.83 * t)
        + 0.30 * np.sin(2 * np.pi * 174.61 * t)
        + 0.25 * np.sin(2 * np.pi * 220.00 * t)
        + 0.15 * np.sin(2 * np.pi * 261.63 * t)
    ).astype(np.float32)
    pad_mono = lowpass(pad_raw, 480.0) * pad_env * 0.26

    bed_mono = drone_mono + pad_mono
    buf = np.column_stack((bed_mono, bed_mono)).astype(np.float32)

    # 3. Beat-synced SFX per Act
    # Act 1: crisp paper flick
    add_sfx(buf, acts["act1"]["startTime"] + 0.25, make_paper_flick(rng), gain=0.6, pan=-0.15)

    # Act 2: digital limit beep near "sixty"
    t_sixty = find_word_time(words, "sixty", acts["act2"]["startTime"], acts["act2"]["startTime"] + 9.0)
    add_sfx(buf, t_sixty, make_digital_beep(1280.0, 0.14), gain=0.45, pan=0.2)

    # Act 3: water rush -> rumble
    t_water = find_word_time(words, "water", acts["act3"]["startTime"], acts["act3"]["startTime"] + 1.5)
    add_sfx(buf, t_water, make_water_rush(rng, 2.5), gain=0.55, pan=0.0)

    # Act 4: accelerating clock ticks + concrete crack
    a4_s = acts["act4"]["startTime"]
    t_crack = find_word_time(words, "cracked", a4_s, a4_s + 11.0)
    tick_t = a4_s + 0.4
    interval = 0.65
    tick_sfx = make_clock_tick()
    while tick_t < t_crack - 0.3:
        add_sfx(buf, tick_t, tick_sfx, gain=0.45, pan=0.1)
        tick_t += interval
        interval = max(0.24, interval * 0.90)
    add_sfx(buf, t_crack, make_concrete_crack(rng), gain=0.75, pan=0.0)

    # Act 5: 5 heavy mechanical switch-clunks
    a5_s = acts["act5"]["startTime"]
    a5_e = acts["act5"]["endTime"]
    ordinals = ["first", "second", "third", "fourth", "fifth"]
    clunk = make_switch_clunk(rng)
    cursor = a5_s
    for idx, word in enumerate(ordinals):
        fallback = a5_s + 3.5 + idx * ((a5_e - a5_s - 4.0) / 5.0)
        t_ord = find_word_time(words, word, cursor, fallback)
        add_sfx(buf, t_ord, clunk, gain=0.75, pan=(-0.2 if idx % 2 == 0 else 0.2))
        cursor = t_ord + 0.5

    # Act 6: valve hiss + faint distant siren cutting abruptly
    t_valve = find_word_time(words, "valve", acts["act6"]["startTime"], acts["act6"]["startTime"] + 1.2)
    add_sfx(buf, t_valve, make_valve_hiss(rng, 2.2), gain=0.5, pan=0.0)
    t_siren = find_word_time(words, "siren", acts["act6"]["startTime"], acts["act6"]["endTime"] - 3.5)
    add_sfx(buf, t_siren, make_distant_siren(2.2), gain=0.45, pan=-0.25)

    # Act 8: deep sub-bass boom on "~1 HOUR PER DEATH"
    t_boom = find_word_time(words, "roughly", acts["act8"]["startTime"], acts["act8"]["startTime"] + 8.0)
    add_sfx(buf, t_boom, make_sub_boom(), gain=0.85, pan=0.0)

    return buf


def write_stereo_wav(path: Path, data: np.ndarray) -> None:
    clipped = np.clip(data, -0.99, 0.99)
    int16 = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(int16.tobytes())


def main() -> None:
    scenes = json.loads((DATA_DIR / "scenes.json").read_text(encoding="utf-8"))
    timings = json.loads((DATA_DIR / "timings.json").read_text(encoding="utf-8"))
    vo_master = RAW_DIR / "vo_master.wav"

    with wave.open(str(vo_master), "rb") as wf:
        total_samples = wf.getnframes()

    bed_buf = synthesize_bed(scenes, timings, total_samples)
    bed_raw = RAW_DIR / "bed_raw.wav"
    write_stereo_wav(bed_raw, bed_buf)

    # Normalize bed to -23.5 LUFS so after sidechain ducking it sits at -25 to -28 LUFS
    bed_norm = RAW_DIR / "bed_norm.wav"
    run_ffmpeg([
        "-i", str(bed_raw),
        "-af", "loudnorm=I=-23.5:TP=-3.0:LRA=9",
        "-ar", str(SAMPLE_RATE),
        "-ac", "2",
        "-c:a", "pcm_s16le",
        str(bed_norm),
    ])

    # Sidechain ducking under VO + clean mix + true-peak safe limiter (< -1.0 dBTP)
    final_mix = RAW_DIR / "audio_final_mix.wav"
    filter_complex = (
        "[0:a]asplit=2[vo_key][vo_mix];"
        "[1:a][vo_key]sidechaincompress=threshold=0.025:ratio=4.5:attack=20:release=260:makeup=1[ducked_bed];"
        "[vo_mix][ducked_bed]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-13.8:TP=-1.5:LRA=8[out]"
    )
    run_ffmpeg([
        "-i", str(vo_master),
        "-i", str(bed_norm),
        "-filter_complex", filter_complex,
        "-map", "[out]",
        "-ar", str(SAMPLE_RATE),
        "-ac", "2",
        "-c:a", "pcm_s16le",
        str(final_mix),
    ])

    # Also measure ducked bed alone for verification
    ducked_bed_wav = RAW_DIR / "bed_ducked_check.wav"
    run_ffmpeg([
        "-i", str(vo_master),
        "-i", str(bed_norm),
        "-filter_complex", "[1:a][0:a]sidechaincompress=threshold=0.025:ratio=4.5:attack=20:release=260:makeup=1[d]",
        "-map", "[d]",
        "-ar", str(SAMPLE_RATE),
        "-ac", "2",
        str(ducked_bed_wav),
    ])

    vo_stats = measure_loudness(vo_master)
    bed_stats = measure_loudness(ducked_bed_wav)
    mix_stats = measure_loudness(final_mix)
    ducked_bed_wav.unlink(missing_ok=True)

    with wave.open(str(final_mix), "rb") as wf:
        dur = wf.getnframes() / float(wf.getframerate())

    print(f"[build_soundscape] vo_master.wav      -> LUFS={vo_stats['i']:.2f} | TP={vo_stats['tp']:.2f} dBTP")
    print(f"[build_soundscape] ducked bed         -> LUFS={bed_stats['i']:.2f} | TP={bed_stats['tp']:.2f} dBTP")
    print(f"[build_soundscape] audio_final_mix.wav -> duration={dur:.3f}s | LUFS={mix_stats['i']:.2f} | TP={mix_stats['tp']:.2f} dBTP")


if __name__ == "__main__":
    main()

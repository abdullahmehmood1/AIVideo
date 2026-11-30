#!/usr/bin/env python3
"""
Step 1B: High-Tension 46s Shorts Score, Synced SFX, and Sidechain Mix.

Outputs raw/audio_final_mix.wav (VO -14 LUFS, ducked bed ~-23 LUFS, zero clipping).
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
    return {"i": float(d["input_i"]), "tp": float(d["input_tp"]), "lra": float(d["input_lra"])}


def lowpass(sig: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, cutoff / (0.5 * SAMPLE_RATE), btype="low")
    return filtfilt(b, a, sig).astype(np.float32)


def bandpass(sig: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, [low / (0.5 * SAMPLE_RATE), high / (0.5 * SAMPLE_RATE)], btype="band")
    return filtfilt(b, a, sig).astype(np.float32)


def add_sfx(buf: np.ndarray, start_s: float, sfx: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    idx = max(0, int(start_s * SAMPLE_RATE))
    end = min(len(buf), idx + len(sfx))
    if end <= idx:
        return
    chunk = sfx[: end - idx] * gain
    buf[idx:end, 0] += chunk * np.sqrt(0.5 * (1.0 - pan))
    buf[idx:end, 1] += chunk * np.sqrt(0.5 * (1.0 + pan))


def make_sub_boom(dur: float = 1.6, start_hz: float = 78.0, end_hz: float = 34.0) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    freq = start_hz * np.exp(-t * 2.8) + end_hz
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    return (np.sin(phase) * np.exp(-t * 2.1) * 0.95).astype(np.float32)


def make_dying_siren(dur: float = 1.8) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    freq = (540.0 - 180.0 * (t / dur)) + 90.0 * np.sin(2 * np.pi * 1.8 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    siren = lowpass(np.sin(phase).astype(np.float32), 950.0)
    cut = np.where(t > dur - 0.03, np.maximum(0.0, (dur - t) / 0.03), 1.0)
    return (siren * np.exp(-t * 0.6) * cut * 0.35).astype(np.float32)


def make_concrete_crack(rng: np.random.Generator) -> np.ndarray:
    dur = 0.75
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    snap = bandpass(noise, 700, 4200) * np.exp(-t * 24.0) * 0.75
    thud = np.sin(2 * np.pi * (95.0 * np.exp(-t * 3.5) + 38.0) * t) * np.exp(-t * 5.5) * 0.85
    return (snap + thud).astype(np.float32)


def make_barrier_slam(rng: np.random.Generator) -> np.ndarray:
    dur = 0.24
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    metal = np.sin(2 * np.pi * 380 * t) * np.exp(-t * 38.0) * 0.35
    thump = np.sin(2 * np.pi * 85 * t) * np.exp(-t * 22.0) * 0.75
    grit = bandpass(rng.standard_normal(len(t)).astype(np.float32), 600, 2600) * np.exp(-t * 40.0) * 0.35
    return (metal + thump + grit).astype(np.float32)


def make_valve_blowout(rng: np.random.Generator, dur: float = 2.0) -> np.ndarray:
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    noise = rng.standard_normal(len(t)).astype(np.float32)
    hiss = bandpass(noise, 1800, 6800) * np.exp(-t * 1.3) * (1.0 - np.exp(-t * 30.0)) * 0.45
    pop = np.sin(2 * np.pi * 110 * np.exp(-t * 6.0) * t) * np.exp(-t * 9.0) * 0.7
    return (hiss + pop).astype(np.float32)


def make_tick() -> np.ndarray:
    dur = 0.05
    t = np.linspace(0, dur, int(SAMPLE_RATE * dur), endpoint=False, dtype=np.float32)
    return (np.sin(2 * np.pi * 1550 * t) * np.exp(-t * 110.0) * 0.22).astype(np.float32)


def find_word_time(words: list[dict[str, Any]], target: str, start_after: float = 0.0, fallback: float = 0.0) -> float:
    t_low = target.lower()
    for w in words:
        if w["start"] >= start_after and t_low in w["word"].lower():
            return float(w["start"])
    return fallback


def synthesize_bed(scenes: dict[str, Any], timings: dict[str, Any], total_samples: int) -> np.ndarray:
    rng = np.random.default_rng(198446)
    t = np.linspace(0, total_samples / SAMPLE_RATE, total_samples, endpoint=False, dtype=np.float32)
    acts = {a["id"]: a for a in scenes["acts"]}
    words = timings.get("words", [])

    # Total silence drop right before "one hour in prison per life lost"
    t_one_hour = find_word_time(words, "one", acts["scene5"]["startTime"] + 2.0, acts["scene5"]["endTime"] - 2.6)
    silence_drop_start = max(0.0, t_one_hour - 0.35)

    # Rhythmic dark sub-bass drone (55Hz -> 110Hz) cutting out cleanly at silence_drop_start
    tension = np.clip(t / max(acts["scene4"]["endTime"], 1.0), 0.0, 1.0)
    pulse = 0.55 + 0.45 * np.sin(2 * np.pi * 2.2 * t)
    sub = (
        0.58 * np.sin(2 * np.pi * 55.0 * t)
        + 0.25 * np.sin(2 * np.pi * 82.41 * t) * (0.4 + 0.6 * tension)
        + 0.16 * np.sin(2 * np.pi * 110.0 * t) * tension
    )
    bed_env = np.where(t < silence_drop_start, 0.38 + 0.52 * tension, np.maximum(0.0, 1.0 - (t - silence_drop_start) / 0.06) * 0.8)
    drone = (sub * pulse * bed_env * 0.32).astype(np.float32)

    buf = np.column_stack((drone, drone)).astype(np.float32)

    # Driving rhythmic ticks across Scene 2 & Scene 3
    tick_sfx = make_tick()
    tick_t = acts["scene2"]["startTime"]
    while tick_t < acts["scene3"]["endTime"]:
        add_sfx(buf, tick_t, tick_sfx, gain=0.45, pan=0.1)
        tick_t += 0.5

    # Scene 1: Immediate hook impact boom at 0.0s + dying siren cutoff
    add_sfx(buf, 0.02, make_sub_boom(1.3, 85.0, 36.0), gain=0.85)
    t_siren = find_word_time(words, "siren", 0.0, 2.2)
    add_sfx(buf, max(0.2, t_siren - 0.8), make_dying_siren(1.5), gain=0.55, pan=-0.2)

    # Scene 2: Concrete crack on "cracked"
    t_crack = find_word_time(words, "cracked", acts["scene2"]["startTime"], acts["scene2"]["endTime"] - 1.2)
    add_sfx(buf, t_crack, make_concrete_crack(rng), gain=0.8)

    # Scene 3: 5 sharp slams on every barrier
    slam = make_barrier_slam(rng)
    cursor = acts["scene3"]["startTime"] + 1.2
    for idx, kw in enumerate(["cooler", "dump", "scrubber", "flare", "water"]):
        fb = cursor + 1.5
        ts = find_word_time(words, kw, cursor, fb)
        add_sfx(buf, ts, slam, gain=0.82, pan=(-0.22 if idx % 2 == 0 else 0.22))
        cursor = ts + 0.4

    # Scene 4: Valve blowout + hiss
    t_blew = find_word_time(words, "blew", acts["scene4"]["startTime"], acts["scene4"]["startTime"] + 1.4)
    add_sfx(buf, t_blew, make_valve_blowout(rng, 2.0), gain=0.72)

    # Scene 5: Deep cinematic sub-boom on "one hour in prison per life lost"
    add_sfx(buf, t_one_hour, make_sub_boom(1.8, 72.0, 32.0), gain=0.95)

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

    bed_norm = RAW_DIR / "bed_norm.wav"
    run_ffmpeg([
        "-i", str(bed_raw),
        "-af", "loudnorm=I=-20.5:TP=-2.5:LRA=9",
        "-ar", str(SAMPLE_RATE),
        "-ac", "2",
        "-c:a", "pcm_s16le",
        str(bed_norm),
    ])

    final_mix = RAW_DIR / "audio_final_mix.wav"
    filter_complex = (
        "[0:a]asplit=2[vo_key][vo_mix];"
        "[1:a][vo_key]sidechaincompress=threshold=0.025:ratio=4.0:attack=15:release=220:makeup=1[ducked_bed];"
        "[vo_mix][ducked_bed]amix=inputs=2:duration=first:normalize=0,"
        "loudnorm=I=-13.8:TP=-1.4:LRA=8[out]"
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

    ducked_check = RAW_DIR / "bed_ducked_check.wav"
    run_ffmpeg([
        "-i", str(vo_master),
        "-i", str(bed_norm),
        "-filter_complex", "[1:a][0:a]sidechaincompress=threshold=0.025:ratio=4.0:attack=15:release=220:makeup=1[d]",
        "-map", "[d]", "-ar", str(SAMPLE_RATE), "-ac", "2", str(ducked_check),
    ])

    vo_stats = measure_loudness(vo_master)
    bed_stats = measure_loudness(ducked_check)
    mix_stats = measure_loudness(final_mix)
    ducked_check.unlink(missing_ok=True)

    with wave.open(str(final_mix), "rb") as wf:
        dur = wf.getnframes() / float(wf.getframerate())

    print(f"[build_soundscape] vo_master.wav       -> LUFS={vo_stats['i']:.2f} | TP={vo_stats['tp']:.2f} dBTP")
    print(f"[build_soundscape] ducked bed          -> LUFS={bed_stats['i']:.2f} | TP={bed_stats['tp']:.2f} dBTP")
    print(f"[build_soundscape] audio_final_mix.wav -> duration={dur:.3f}s | LUFS={mix_stats['i']:.2f} | TP={mix_stats['tp']:.2f} dBTP")


if __name__ == "__main__":
    main()

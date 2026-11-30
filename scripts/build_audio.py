#!/usr/bin/env python3
"""
Phase 2A: Voiceover Generation, Broadcast Mastering, and Word-Level Timings.

Generates raw/vo_master.wav (-14 LUFS), video-app/src/data/timings.json,
and video-app/src/data/scenes.json (30 FPS, continuous from frame 0).
"""

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import wave
from pathlib import Path
from typing import Any

import numpy as np
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw"
DATA_DIR = ROOT / "video-app" / "src" / "data"
SEGMENTS_DIR = RAW_DIR / "vo_segments"

FPS = 30
SAMPLE_RATE = 48000
PAUSE_SLASH_S = 0.40
PAUSE_PARA_S = 0.45
PAUSE_ACT_S = 0.65

ACTS = [
    {
        "id": "act1",
        "actNumber": 1,
        "name": "The Warning",
        "paragraphs": [
            "Months before half a million people were poisoned in their sleep, a local journalist printed a warning that nobody wanted to read: Bhopal was sitting on a volcano. // Nobody listened."
        ],
    },
    {
        "id": "act2",
        "actNumber": 2,
        "name": "Tank E-610 Cutaway",
        "paragraphs": [
            "On the night of December 2nd, 1984, inside the Union Carbide pesticide plant in central India, underground steel tank E-610 held forty-two tons of methyl isocyanate—a chemical so volatile it had to be kept ice cold, sealed away from even a drop of water. // Safety rules capped that tank at sixty percent full. That night, it was packed past seventy-five."
        ],
    },
    {
        "id": "act3",
        "actNumber": 3,
        "name": "Water Ingress & Runaway Reaction",
        "paragraphs": [
            "Sometime after nine PM, water got inside. // Investigators traced it to workers flushing clogged pipes without a steel isolation plate; the company later claimed sabotage by a disgruntled employee. Either way, the moment water touched the chemical, a runaway reaction ignited."
        ],
    },
    {
        "id": "act4",
        "actNumber": 4,
        "name": "The Ticking Clock & Fracture",
        "paragraphs": [
            "At eleven PM, a control-room operator watched the pressure gauge climb from two PSI to ten—and shrugged it off. Faulty gauges were normal here. // Ninety minutes later, the needle slammed past fifty-five. Outside, the steel shell expanded so violently it cracked the concrete slab buried above it."
        ],
    },
    {
        "id": "act5",
        "actNumber": 5,
        "name": "The 5 Dead Locks",
        "paragraphs": [
            "Five separate safety systems existed to stop what came next. Every single one failed.",
            "First: the refrigeration unit meant to cool the tank—drained of coolant and shut off months earlier to save money. // Second: an emergency dump tank meant to stay empty—already partially full. // Third: the gas scrubber designed to neutralize toxic vapor—offline for weeks. // Fourth: the flare tower built to burn escaping gas—missing a corroded pipe, completely dead. // Fifth: water curtains sprayed by frantic workers—they topped out at ten meters. The poison was pouring out at thirty.",
        ],
    },
    {
        "id": "act6",
        "actNumber": 6,
        "name": "Silent Cloud & Muted Siren",
        "paragraphs": [
            "Just after midnight, the relief valve blew open. // A dense, heavier-than-air cloud rolled silently over the shantytowns pressed against the factory walls. // The plant's external warning siren was shut off after just minutes so it wouldn't alarm the neighborhood."
        ],
    },
    {
        "id": "act7",
        "actNumber": 7,
        "name": "The Human Cost",
        "paragraphs": [
            "Families woke up coughing blood, blinded as the gas burned the moisture in their eyes and lungs. // Thousands flooded hospitals where doctors weren't even told what chemical they were fighting.",
            "By sunrise, thousands lay dead in the streets. Official counts started near four thousand; long-term tallies climbed past fifteen thousand, with over five hundred thousand exposed.",
        ],
    },
    {
        "id": "act8",
        "actNumber": 8,
        "name": "Settlement & Outro",
        "paragraphs": [
            "Five years later, Union Carbide settled for four hundred seventy million dollars. Twenty-six years later, seven former executives received two-year sentences—roughly one hour behind bars for every life lost.",
            "Four decades on, the rusted factory still stands in Bhopal—proof that the deadliest disasters don't happen in a second. They are built, one cut corner at a time.",
        ],
    },
]


def normalize_for_tts(text: str) -> str:
    """Apply pronunciation tweaks for TTS without altering caption text."""
    t = text.strip()
    t = re.sub(r"\bE-610\b", "E six ten", t)
    t = re.sub(r"\bPSI\b", "P S I", t)
    t = re.sub(r"\bPM\b", "P M", t)
    t = t.replace("—", ", ")
    return t


def run_ffmpeg(args: list[str], capture: bool = False) -> subprocess.CompletedProcess:
    cmd = ["ffmpeg", "-hide_banner", "-y", *args]
    return subprocess.run(
        cmd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else subprocess.DEVNULL,
        stderr=subprocess.PIPE if capture else subprocess.DEVNULL,
    )


def decode_to_pcm_float(audio_path: Path) -> np.ndarray:
    """Decode any audio file to 48kHz mono float32 numpy array via FFmpeg."""
    pcm_path = audio_path.with_suffix(".pcm48.raw")
    run_ffmpeg([
        "-i", str(audio_path),
        "-ac", "1",
        "-ar", str(SAMPLE_RATE),
        "-f", "f32le",
        str(pcm_path),
    ])
    data = np.fromfile(pcm_path, dtype=np.float32)
    pcm_path.unlink(missing_ok=True)
    return trim_silence(data)


def trim_silence(samples: np.ndarray, threshold: float = 0.0025, pad_ms: int = 25) -> np.ndarray:
    """Trim leading/trailing dead silence while preserving soft natural edges."""
    if len(samples) == 0:
        return samples
    above = np.where(np.abs(samples) > threshold)[0]
    if len(above) == 0:
        return samples
    pad = int(SAMPLE_RATE * pad_ms / 1000)
    start = max(0, int(above[0]) - pad)
    end = min(len(samples), int(above[-1]) + pad)
    trimmed = samples[start:end].copy()
    fade = min(int(SAMPLE_RATE * 0.01), len(trimmed) // 4)
    if fade > 0:
        trimmed[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        trimmed[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return trimmed


def write_wav_stereo(path: Path, mono_samples: np.ndarray) -> None:
    """Write 48kHz 16-bit stereo WAV."""
    clipped = np.clip(mono_samples, -0.99, 0.99)
    int16 = (clipped * 32767.0).astype(np.int16)
    stereo = np.column_stack((int16, int16)).ravel()
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(stereo.tobytes())


async def synth_edge_tts(text: str, out_mp3: Path, voice: str) -> None:
    import edge_tts
    communicate = edge_tts.Communicate(text, voice=voice, rate="-4%", pitch="-2Hz")
    await communicate.save(str(out_mp3))


def synth_elevenlabs(text: str, out_mp3: Path, api_key: str) -> None:
    import urllib.request
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB")
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.65, "similarity_boost": 0.75},
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        out_mp3.write_bytes(resp.read())


def detect_engine() -> str:
    if (RAW_DIR / "voiceover_custom.wav").exists():
        return "custom_wav"
    if os.getenv("ELEVENLABS_API_KEY"):
        return "elevenlabs"
    try:
        import kokoro  # noqa: F401
        return "kokoro"
    except ImportError:
        return "edge-tts (en-US-AndrewMultilingualNeural)"


def generate_segments_and_stitch(engine: str) -> tuple[Path, list[dict[str, Any]], float]:
    """Generate TTS segments, stitch with exact pauses, and return act timings."""
    SEGMENTS_DIR.mkdir(parents=True, exist_ok=True)
    all_audio: list[np.ndarray] = []
    act_bounds: list[dict[str, Any]] = []
    cursor_samples = 0

    silence_slash = np.zeros(int(SAMPLE_RATE * PAUSE_SLASH_S), dtype=np.float32)
    silence_para = np.zeros(int(SAMPLE_RATE * PAUSE_PARA_S), dtype=np.float32)
    silence_act = np.zeros(int(SAMPLE_RATE * PAUSE_ACT_S), dtype=np.float32)

    eleven_key = os.getenv("ELEVENLABS_API_KEY", "")
    edge_voice = "en-US-AndrewMultilingualNeural"

    for act_idx, act in enumerate(ACTS):
        act_start_s = cursor_samples / SAMPLE_RATE
        for p_idx, para in enumerate(act["paragraphs"]):
            chunks = [c.strip() for c in para.split("//") if c.strip()]
            for c_idx, chunk in enumerate(chunks):
                seg_path = SEGMENTS_DIR / f"{act['id']}_p{p_idx}_c{c_idx}.mp3"
                tts_text = normalize_for_tts(chunk)
                if not seg_path.exists():
                    if engine == "elevenlabs":
                        synth_elevenlabs(tts_text, seg_path, eleven_key)
                    else:
                        asyncio.run(synth_edge_tts(tts_text, seg_path, edge_voice))
                pcm = decode_to_pcm_float(seg_path)
                all_audio.append(pcm)
                cursor_samples += len(pcm)

                if c_idx < len(chunks) - 1:
                    all_audio.append(silence_slash)
                    cursor_samples += len(silence_slash)

            if p_idx < len(act["paragraphs"]) - 1:
                all_audio.append(silence_para)
                cursor_samples += len(silence_para)

        # Include trailing inter-act pause inside act duration except after final act
        if act_idx < len(ACTS) - 1:
            all_audio.append(silence_act)
            cursor_samples += len(silence_act)

        act_end_s = cursor_samples / SAMPLE_RATE
        act_bounds.append({
            "id": act["id"],
            "actNumber": act["actNumber"],
            "name": act["name"],
            "startTime": round(act_start_s, 4),
            "endTime": round(act_end_s, 4),
            "text": " ".join(act["paragraphs"]).replace(" // ", " "),
        })

    stitched = np.concatenate(all_audio) if all_audio else np.zeros(SAMPLE_RATE, dtype=np.float32)
    stitched_wav = RAW_DIR / "vo_stitched.wav"
    write_wav_stereo(stitched_wav, stitched)
    total_duration = len(stitched) / SAMPLE_RATE
    return stitched_wav, act_bounds, total_duration


def master_voiceover(input_wav: Path, output_wav: Path) -> dict[str, float]:
    """Apply broadcast EQ, compression, and two-pass -14 LUFS loudnorm."""
    pre_filter = (
        "highpass=f=80,"
        "equalizer=f=3000:t=q:w=1.2:g=2,"
        "acompressor=threshold=-18dB:ratio=2.5:attack=15:release=120:makeup=2dB"
    )
    # Pass 1: measure
    p1 = run_ffmpeg([
        "-i", str(input_wav),
        "-af", f"{pre_filter},loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json",
        "-f", "null", "-",
    ], capture=True)
    json_match = re.search(r"\{[\s\S]*\}", p1.stderr)
    if not json_match:
        raise RuntimeError(f"loudnorm pass 1 failed to output JSON:\n{p1.stderr}")
    stats = json.loads(json_match.group(0))

    # Pass 2: linear normalize
    ln_filter = (
        f"{pre_filter},"
        f"loudnorm=I=-14:TP=-1.5:LRA=7:linear=true:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}"
    )
    run_ffmpeg([
        "-i", str(input_wav),
        "-af", ln_filter,
        "-ar", str(SAMPLE_RATE),
        "-ac", "2",
        "-c:a", "pcm_s16le",
        str(output_wav),
    ])
    return measure_loudness(output_wav)


def measure_loudness(wav_path: Path) -> dict[str, float]:
    res = run_ffmpeg([
        "-i", str(wav_path),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json",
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


def get_wav_duration(wav_path: Path) -> float:
    with wave.open(str(wav_path), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def build_scenes_json(act_bounds: list[dict[str, Any]], total_duration: float) -> dict[str, Any]:
    """Convert act boundaries into continuous 30 FPS frame ranges with zero gaps."""
    total_frames = round(total_duration * FPS)
    scenes = []
    prev_end_frame = 0

    for i, act in enumerate(act_bounds):
        start_frame = prev_end_frame
        if i == len(act_bounds) - 1:
            end_frame = total_frames
        else:
            end_frame = round(act["endTime"] * FPS)
        duration_frames = end_frame - start_frame
        scenes.append({
            "id": act["id"],
            "actNumber": act["actNumber"],
            "name": act["name"],
            "startTime": round(start_frame / FPS, 4),
            "endTime": round(end_frame / FPS, 4),
            "duration": round(duration_frames / FPS, 4),
            "startFrame": start_frame,
            "endFrame": end_frame,
            "durationInFrames": duration_frames,
            "text": act["text"],
        })
        prev_end_frame = end_frame

    return {
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "totalDuration": round(total_duration, 4),
        "totalFrames": total_frames,
        "acts": scenes,
    }


def transcribe_words(vo_master: Path, whisper_model_name: str) -> dict[str, Any]:
    from faster_whisper import WhisperModel
    model = WhisperModel(whisper_model_name, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        str(vo_master),
        language="en",
        word_timestamps=True,
        vad_filter=False,
    )
    words = []
    segs_out = []
    for seg in segments:
        segs_out.append({
            "start": round(seg.start, 3),
            "end": round(seg.end, 3),
            "text": seg.text.strip(),
        })
        for w in (seg.words or []):
            words.append({
                "word": w.word.strip(),
                "start": round(w.start, 3),
                "end": round(w.end, 3),
                "startFrame": round(w.start * FPS),
                "endFrame": round(w.end * FPS),
                "probability": round(w.probability, 3),
            })
    return {
        "model": whisper_model_name,
        "language": info.language,
        "duration": round(info.duration, 4),
        "fps": FPS,
        "wordCount": len(words),
        "segments": segs_out,
        "words": words,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build mastered VO, timings.json, and scenes.json")
    parser.add_argument("--whisper-model", default="base", help="faster-whisper model (tiny, base, small, medium, large-v3-turbo)")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    engine = detect_engine()
    print(f"[build_audio] Voice engine: {engine}")

    custom_wav = RAW_DIR / "voiceover_custom.wav"
    vo_master = RAW_DIR / "vo_master.wav"

    if engine == "custom_wav":
        total_dur = get_wav_duration(custom_wav)
        # Evenly divide fallback if custom wav provided without stitched bounds
        step = total_dur / len(ACTS)
        act_bounds = [
            {
                "id": a["id"],
                "actNumber": a["actNumber"],
                "name": a["name"],
                "startTime": round(i * step, 4),
                "endTime": round((i + 1) * step, 4),
                "text": " ".join(a["paragraphs"]).replace(" // ", " "),
            }
            for i, a in enumerate(ACTS)
        ]
        vo_stats = master_voiceover(custom_wav, vo_master)
    else:
        stitched_wav, act_bounds, total_dur = generate_segments_and_stitch(engine)
        vo_stats = master_voiceover(stitched_wav, vo_master)

    actual_dur = get_wav_duration(vo_master)
    print(f"[build_audio] vo_master.wav -> duration={actual_dur:.3f}s | LUFS={vo_stats['i']:.2f} | TP={vo_stats['tp']:.2f} dBTP")

    scenes_data = build_scenes_json(act_bounds, actual_dur)
    (DATA_DIR / "scenes.json").write_text(json.dumps(scenes_data, indent=2), encoding="utf-8")
    print(f"[build_audio] Wrote {DATA_DIR / 'scenes.json'} ({scenes_data['totalFrames']} frames @ {FPS} FPS)")

    timings_data = transcribe_words(vo_master, args.whisper_model)
    (DATA_DIR / "timings.json").write_text(json.dumps(timings_data, indent=2), encoding="utf-8")
    print(f"[build_audio] Wrote {DATA_DIR / 'timings.json'} ({timings_data['wordCount']} words)")


if __name__ == "__main__":
    main()

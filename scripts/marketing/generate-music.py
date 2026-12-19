# Generates the original, royalty-free music beds for the Celebora advertisement.
# Every note is synthesised here, so there are no licensing restrictions.
#
# Output: assets/ad/audio/music/warm.wav, elegant.wav
# Usage:  python scripts/marketing/generate-music.py

from __future__ import annotations

import math
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "ad" / "audio" / "music"
SR = 44100
BPM = 80
BEAT = 60 / BPM
SECONDS = 126


def midi(note: int) -> float:
    return 440.0 * (2 ** ((note - 69) / 12))


def pluck(freq: float, length: float, amp: float) -> np.ndarray:
    t = np.arange(int(SR * length)) / SR
    env = np.exp(-t * 5.5) * (1 - np.exp(-t * 250))
    tone = (
        np.sin(2 * math.pi * freq * t)
        + 0.45 * np.sin(2 * math.pi * freq * 2 * t)
        + 0.18 * np.sin(2 * math.pi * freq * 3 * t)
    )
    return amp * env * tone


def pad_chord(notes: list[int], length: float, amp: float) -> np.ndarray:
    t = np.arange(int(SR * length)) / SR
    attack = np.clip(t / 0.9, 0, 1)
    release = np.clip((length - t) / 1.1, 0, 1)
    env = attack * release
    out = np.zeros_like(t)
    for note in notes:
        f = midi(note)
        slow = 1 + 0.35 * np.sin(2 * math.pi * 0.11 * t + note)
        out += (
            np.sin(2 * math.pi * f * t)
            + 0.5 * np.sin(2 * math.pi * (f * 1.002) * t)
            + 0.28 * np.sin(2 * math.pi * f * 0.5 * t)
            + 0.12 * np.sin(2 * math.pi * f * 2 * t)
        ) * slow
    return amp * env * out / max(1, len(notes))


def bass_note(note: int, length: float, amp: float) -> np.ndarray:
    t = np.arange(int(SR * length)) / SR
    env = np.clip(t / 0.05, 0, 1) * np.clip((length - t) / 0.4, 0, 1)
    return amp * env * (np.sin(2 * math.pi * midi(note) * t) + 0.25 * np.sin(2 * math.pi * midi(note) * 2 * t))


def add(buf: np.ndarray, start: float, sig: np.ndarray, pan: float = 0.5) -> None:
    i = int(start * SR)
    if i >= len(buf):
        return
    seg = sig[: len(buf) - i]
    left = math.cos(pan * math.pi / 2)
    right = math.sin(pan * math.pi / 2)
    buf[i : i + len(seg), 0] += seg * left * 1.35
    buf[i : i + len(seg), 1] += seg * right * 1.35


def render(name: str, progression: list[tuple[list[int], int, list[int]]]) -> None:
    total = int(SR * SECONDS)
    buf = np.zeros((total, 2), dtype=np.float64)
    bar = 4 * BEAT
    t0 = 0.0
    idx = 0
    while t0 < SECONDS:
        chord_notes, root, arp_notes = progression[idx % len(progression)]
        add(buf, t0, pad_chord(chord_notes, bar + 0.9, 0.34), 0.5)
        add(buf, t0, bass_note(root, bar * 0.95, 0.32), 0.5)
        # gentle 8th-note arpeggio
        pattern = [0, 1, 2, 1, 0, 2, 1, 2]
        for step in range(8):
            note = arp_notes[pattern[step]]
            pan = 0.32 + 0.36 * ((step % 3) / 2)
            add(buf, t0 + step * BEAT / 2, pluck(midi(note), 0.9, 0.2), pan)
        t0 += bar
        idx += 1

    # Soft fade in/out
    fade = int(SR * 1.5)
    ramp = np.linspace(0, 1, fade)
    buf[:fade] *= ramp[:, None]
    buf[-fade:] *= ramp[::-1, None]

    peak = np.max(np.abs(buf))
    buf = buf / peak * 0.82
    pcm = (buf * 32767).astype(np.int16)

    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / f"{name}.wav"
    with wave.open(str(target), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"wrote {target.relative_to(ROOT)} ({target.stat().st_size} bytes)")


# D major: D A Bm G — warm, hopeful
render(
    "warm",
    [
        ([50, 57, 62, 66], 38, [62, 66, 69, 74]),  # D
        ([45, 52, 57, 61], 33, [57, 61, 64, 69]),  # A
        ([47, 54, 59, 62], 35, [59, 62, 66, 71]),  # Bm
        ([43, 50, 55, 59], 31, [55, 59, 62, 67]),  # G
    ],
)

# Bm G D A — elegant, cinematic
render(
    "elegant",
    [
        ([47, 54, 59, 62], 35, [59, 62, 66, 71]),
        ([43, 50, 55, 59], 31, [55, 59, 62, 67]),
        ([50, 57, 62, 66], 38, [62, 66, 69, 74]),
        ([45, 52, 57, 61], 33, [57, 61, 64, 69]),
    ],
)

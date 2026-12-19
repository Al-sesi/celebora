"""Generate the narration tracks for the Celebora advertisement.

Usage:
  python scripts/marketing/generate-narration.py            # all durations x voices
  python scripts/marketing/generate-narration.py 90 female  # only one combination

Voices:
  female -> en-NG-EzinneNeural (warm Nigerian English)
  male   -> en-NG-AbeoNeural   (confident Nigerian English)

Output: assets/ad/audio/narration/<duration>/<scene>-<voice>.mp3
Requires: pip install edge-tts
"""
from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "assets" / "ad" / "script.json"
OUT = ROOT / "assets" / "ad" / "audio" / "narration"

VOICES = {
    "female": {"voice": "en-NG-EzinneNeural", "rate": "-4%", "pitch": "+0Hz"},
    "male": {"voice": "en-NG-AbeoNeural", "rate": "-4%", "pitch": "+0Hz"},
}


async def synth(text: str, voice: str, rate: str, pitch: str, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            tmp = target.with_suffix(".part.mp3")
            communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
            await communicate.save(str(tmp))
            if tmp.stat().st_size < 3000:
                raise RuntimeError("synthesised audio was too small")
            tmp.replace(target)
            return
        except Exception as error:  # noqa: BLE001 - retry transient network failures
            last_error = error
            await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"failed to synthesise {target.name}: {last_error}")


def is_valid(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 3000:
        return False
    data = path.read_bytes()
    # MP3 frames start with an ID3 tag or an 0xFFEx sync word.
    return data[:3] == b"ID3" or (data[0] == 0xFF and (data[1] & 0xE0) == 0xE0)


async def main() -> None:
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    durations = [sys.argv[1]] if len(sys.argv) > 1 else list(data["durations"].keys())
    voice_keys = [sys.argv[2]] if len(sys.argv) > 2 else list(VOICES.keys())
    for duration in durations:
        scenes = data["durations"][duration]["scenes"]
        for key in voice_keys:
            cfg = VOICES[key]
            for scene in scenes:
                target = OUT / duration / f"{scene['id']}-{key}.mp3"
                if is_valid(target):
                    continue
                await synth(scene["narration"], cfg["voice"], cfg["rate"], cfg["pitch"], target)
                print(f"generated {target.relative_to(ROOT)} ({target.stat().st_size} bytes)")
                await asyncio.sleep(0.6)


if __name__ == "__main__":
    asyncio.run(main())

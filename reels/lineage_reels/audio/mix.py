"""Mix narration and score into one track: voice on top, music ducked under speech, then
loudness-normalised (EBU R128, -16 LUFS integrated, -1.5 dBTP) for phones."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from . import music, sfx
from .voice import SAMPLE_RATE as VOICE_SR

MUSIC_GAIN = 0.26  # under the voice, before ducking
SFX_GAIN = 0.32  # sound design sits between music and voice
SFX_DUCK = 0.7  # sound design level while speech is present
DUCK = 0.45  # music level while speech is present
TARGET_LUFS = -16


def narration_track(timing: dict, duration: float) -> np.ndarray:
    """Mono voice track at 48 kHz with each scene clip placed where the timing plan says."""
    n = int(duration * music.SR)
    track = np.zeros(n)
    for w in timing["scenes"]:
        if not w.get("audio"):
            continue
        clip, sr = sf.read(w["audio"], dtype="float32")
        if sr != VOICE_SR:
            raise RuntimeError(f"{w['audio']} is {sr} Hz")
        clip = resample_poly(clip, music.SR, VOICE_SR)
        i0 = int(w["voice_start"] * music.SR)
        i1 = min(n, i0 + len(clip))
        track[i0:i1] += clip[: i1 - i0]
    return track


def _duck_envelope(voice: np.ndarray) -> np.ndarray:
    hop = int(0.01 * music.SR)
    m = len(voice) // hop + 1
    env = np.array([np.abs(voice[i * hop : (i + 1) * hop]).max(initial=0) for i in range(m)])
    active = (env > 0.02).astype(float)
    # Open quickly before speech, release slowly after it.
    smooth = np.zeros_like(active)
    level = 0.0
    for i in range(m - 1, -1, -1):  # look-ahead pass: start ducking ~150 ms early
        level = max(active[i], level * 0.93)
        smooth[i] = level
    level = 0.0
    for i in range(m):
        level = max(smooth[i], level * 0.97)
        smooth[i] = level
    gain = 1 - (1 - DUCK) * smooth
    return np.repeat(gain, hop)[: len(voice)]


def mix(timing: dict, out: Path) -> tuple[Path, Path, dict]:
    duration = timing["duration"]
    voice = narration_track(timing, duration)
    events_file = out / "sfx.json"
    events = json.loads(events_file.read_text())["events"] if events_file.exists() else []
    accents = [e["t"] for e in events if e["kind"] == "reveal"]
    style = timing.get("music") or {}
    score = music.score(
        timing["scenes"], duration, seed=style.get("seed", 7), accents=accents,
        transpose=style.get("transpose", 0), bpm=style.get("bpm", music.BPM), chords=style.get("chords"),
    )
    effects = sfx.track(events, duration)
    gain = _duck_envelope(voice)
    sfx_gain = 1 - (1 - SFX_DUCK) * (1 - gain) / (1 - DUCK)
    stereo = score * MUSIC_GAIN * gain + effects * SFX_GAIN * sfx_gain + voice[None, :] * 0.9
    sf.write(out / "sfx.wav", (effects * SFX_GAIN).T, music.SR, subtype="PCM_16")
    raw = out / "mix-raw.wav"
    sf.write(raw, stereo.T, music.SR, subtype="FLOAT")
    sf.write(out / "narration.wav", voice, music.SR, subtype="PCM_16")
    sf.write(out / "music.wav", score.T * MUSIC_GAIN, music.SR, subtype="PCM_16")

    # Two-pass loudnorm: measure, then apply with the measured values (linear mode).
    target = f"I={TARGET_LUFS}:TP=-1.5:LRA=11"
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(raw), "-af", f"loudnorm={target}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    stats = json.loads(probe[probe.rindex("{") : probe.rindex("}") + 1])
    final = out / "mix.wav"
    second = (
        f"loudnorm={target}:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true"
    )
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", second, "-ar", str(music.SR), str(final)], check=True)
    return final, out / "narration.wav", stats

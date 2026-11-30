"""Bridge to the Remotion studio (reels/studio): named events, props, sound cues, layout checks.

A reel that has `library/<id>/studio/Reel.tsx` is composed by Remotion. Python keeps what it does
well: it resolves the reel's `sheet.json` (named events anchored to measured caption cues) into
absolute times, derives the sound design from the same events (so picture and sound share one
clock), writes `out/props.json` for the composition, and checks caption fit with the real font.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from ..design.fonts import INSTANCES, ensure_fonts
from ..paths import CACHE, LIBRARY, REELS, out_dir
from .storyboard import Plan

STUDIO = REELS / "studio"
GENERATED = STUDIO / "src" / "generated" / "reels.ts"
FPS = 30
CAPTION_WIDTH_PX = 840
CAPTION_FONT_PX = 46

_ANCHOR = re.compile(r"^(?P<scene>[a-z]+)\.(?P<what>start|end|\d+(?:\.end)?)(?P<off>[+-]\d+(?:\.\d+)?)?$")


def has_studio(reel_id: str) -> bool:
    return (LIBRARY / reel_id / "studio" / "Reel.tsx").exists()


def resolve(anchor: str, timing: dict) -> float:
    m = _ANCHOR.match(anchor.replace(" ", ""))
    if not m:
        raise ValueError(f"bad anchor {anchor!r}; use scene.start, scene.end, scene.N or scene.N.end with an optional +/-seconds")
    scene, what, off = m["scene"], m["what"], float(m["off"] or 0)
    window = next((w for w in timing["scenes"] if w["id"] == scene), None)
    if window is None:
        raise ValueError(f"anchor {anchor!r}: no scene {scene}")
    if what in ("start", "end"):
        base = window[what]
    else:
        idx, _, end = what.partition(".")
        cues = [c for c in timing["cues"] if c["scene"] == scene]
        if int(idx) >= len(cues):
            raise ValueError(f"anchor {anchor!r}: scene {scene} has {len(cues)} cues")
        base = cues[int(idx)]["end" if end else "start"]
    return round(base + off, 3)


def events(plan: Plan, timing: dict) -> tuple[dict, list[dict]]:
    sheet = json.loads((plan.root / "sheet.json").read_text())
    named, sfx = {}, []
    for e in sheet["events"]:
        start = resolve(e["at"], timing)
        end = resolve(e["until"], timing) if "until" in e else round(start + e.get("dur", 0.0), 3)
        if end < start:
            raise ValueError(f"event {e['name']} ends before it starts ({start} > {end})")
        if not 0 <= start <= timing["duration"]:
            raise ValueError(f"event {e['name']} starts outside the reel at {start}s")
        named[e["name"]] = {"start": start, "end": end}
        if e.get("sfx"):
            cue = {"t": start, "kind": e["sfx"], "gain": e.get("gain", 1.0), "pan": e.get("pan", 0.0)}
            if e["sfx"] in ("shimmer", "rise", "whoosh", "slide"):
                cue["dur"] = max(0.3, end - start)
            sfx.append(cue)
    return named, sorted(sfx, key=lambda c: c["t"])


def props(plan: Plan, timing: dict, named: dict) -> dict:
    sb, src = plan.storyboard, plan.source
    claims = plan.claims
    honesty = []
    for s, w in zip(sb["scenes"], timing["scenes"]):
        if s["honesty"] == "reported":
            where = next((claims[c]["figure_or_table"] for c in s["claim_ids"] if claims[c]["figure_or_table"]), None)
            label = f"Reported result, {where}" if where else "Reported result"
        elif s["honesty"] == "illustration":
            label = "Conceptual illustration"
        else:
            label = ""
        honesty.append({"start": w["start"], "end": w["end"], "label": label, "kind": s["honesty"]})
    return {
        "reel": {"id": plan.reel_id},
        "header": {"title": src["short_title"], "credit": src["attribution"]},
        "honesty": honesty,
        "timing": {"duration": timing["duration"], "scenes": [{k: w[k] for k in ("id", "start", "end")} for w in timing["scenes"]], "cues": timing["cues"]},
        "events": named,
        "chart": sb.get("chart"),
        "labels": {s["id"]: s["on_screen_text"] for s in sb["scenes"]},
        "audio": "mix.wav" if timing["mode"] == "measured" else None,
    }


def caption_report(timing: dict) -> dict:
    """Check every caption fits in two lines at the frame's caption size, measured with the real font."""
    from PIL import ImageFont

    ensure_fonts()
    family = INSTANCES["text"][0]
    font = ImageFont.truetype(str(CACHE / "fonts" / f"{family.replace(' ', '')}.ttf"), CAPTION_FONT_PX)
    problems, snapshots = [], []
    for c in timing["cues"]:
        words, lines, line = c["text"].split(), [], ""
        for w in words:
            trial = (line + " " + w).strip()
            if line and font.getlength(trial) > CAPTION_WIDTH_PX:
                lines.append(line)
                line = w
            else:
                line = trial
        lines.append(line)
        snapshots.append({"t": c["start"], "texts": [{"role": "caption", "text": c["text"], "lines": len(lines)}], "problems": []})
        if len(lines) > 2:
            problems.append(f"caption {c['text']!r} needs {len(lines)} lines")
    return {"engine": "remotion", "snapshots": snapshots, "problems": problems, "fonts": {"text": family}}


def write(plan: Plan, timing: dict) -> dict:
    out = out_dir(plan.reel_id)
    named, sfx = events(plan, timing)
    doc = props(plan, timing, named)
    (out / "props.json").write_text(json.dumps(doc, indent=2))
    (out / "sfx.json").write_text(json.dumps({"reel_id": plan.reel_id, "events": sfx}, indent=2))
    report = caption_report(timing)
    (out / "layout.json").write_text(json.dumps(report, indent=2))
    if report["problems"]:
        plan.errors.extend(report["problems"])
    write_registry()
    return doc


def write_registry() -> Path:
    """reels/studio/src/generated/reels.ts: one import per reel that has a Remotion scene."""
    ids = sorted(p.parent.parent.name for p in LIBRARY.glob("*/studio/Reel.tsx"))
    lines = ["// Generated by the reel pipeline (lineage_reels/pipeline/studio.py). Do not edit.", "import type React from 'react'"]
    for i, rid in enumerate(ids):
        lines.append(f"import R{i} from '../../../library/{rid}/studio/Reel'")
    lines.append("")
    lines.append("export const reels: { id: string; component: React.FC<any> }[] = [")
    lines += [f"  {{ id: '{rid}', component: R{i} }}," for i, rid in enumerate(ids)]
    lines.append("]")
    GENERATED.parent.mkdir(parents=True, exist_ok=True)
    GENERATED.write_text("\n".join(lines) + "\n")
    return GENERATED

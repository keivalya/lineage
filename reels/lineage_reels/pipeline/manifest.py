"""manifest.json: the per-reel record. One per library/<id>/, written by the pipeline.

Status rules:
- render_failed: the last render raised (out/render_error.txt exists).
- draft: no passing validation for the current render.
- needs_review: the render validates but review.json is missing, stale (scored a different
  render), fails a hard gate or scores under 85.
- validated: validation passed and review.json clears every gate for this exact render.
- published: set by a person once the deploy that carries the reel is live. Never automatic.

Assets are content-addressed: served and release names carry the first 8 hex digits of their
sha256, so a re-render never overwrites a file a browser has cached, and the manifest pins exactly
which bytes belong to which version.
"""

from __future__ import annotations

import json
import platform
import subprocess
from datetime import datetime, timezone
from functools import cache
from importlib.metadata import version
from pathlib import Path

from jsonschema import Draft202012Validator

from .. import PROMPT_VERSION
from ..design import layout
from ..paths import REPO, SCHEMAS, out_dir, reel_dir
from . import storyboard as sb_mod
from .validate import sha256

PASS_SCORE = 85
RELEASE_TAG = "reel-assets"  # not "reels": a tag must not share a name with a branch


@cache
def storage() -> dict:
    """The GitHub repository whose release holds reel binaries (from the git remote)."""
    url = subprocess.run(["git", "-C", str(REPO), "remote", "get-url", "origin"], capture_output=True, text=True, check=True).stdout.strip()
    repo = url.removesuffix(".git").split("github.com")[-1].lstrip(":/")
    return {"kind": "github-release", "repo": repo, "tag": RELEASE_TAG}


def _asset(root: Path, rel: str, *, site: str | None, release: str | None) -> dict:
    path = root / rel
    digest = sha256(path)
    short = digest[:8]
    return {
        "file": rel,
        "bytes": path.stat().st_size,
        "sha256": digest,
        "site": site.format(h=short) if site else None,
        "release": release.format(h=short) if release else None,
    }


def assets(reel_id: str) -> dict:
    root = reel_dir(reel_id)
    base = f"/reels/{reel_id}"
    return {
        "master": _asset(root, "out/reel.mp4", site=None, release=f"{reel_id}--master-{{h}}.mp4"),
        "web": _asset(root, "out/web.mp4", site=f"{base}/web-{{h}}.mp4", release=f"{reel_id}--web-{{h}}.mp4"),
        "poster": _asset(root, "out/poster.jpg", site=f"{base}/poster-{{h}}.jpg", release=f"{reel_id}--poster-{{h}}.jpg"),
        "captions_vtt": _asset(root, "captions.vtt", site=f"{base}/captions-{{h}}.vtt", release=None),
        "captions_srt": _asset(root, "captions.srt", site=None, release=None),
    }


def _review(root: Path, video_sha: str | None) -> tuple[str, str, int | None, list[str]]:
    path = root / "review.json"
    if not path.exists():
        return "needs_review", "pending", None, ["review.json missing"]
    review = json.loads(path.read_text())
    errors = [e.message for e in Draft202012Validator(json.loads((SCHEMAS / "review.schema.json").read_text())).iter_errors(review)]
    if errors:
        return "needs_review", "pending", None, [f"review.json invalid: {errors[0]}"]
    reasons = []
    if review["reviewed_render"] != video_sha:
        reasons.append("review.json scored a different render")
    failed = [k for k, v in review["hard_gates"].items() if v]
    if failed:
        reasons.append(f"hard gates failed: {failed}")
    score = sum(review["scores"].values())
    if score < PASS_SCORE:
        reasons.append(f"score {score} under {PASS_SCORE}")
    editorial = "approved" if review.get("approved_by") and not reasons else ("changes_requested" if failed else "pending")
    return ("needs_review" if reasons else "validated"), editorial, score, reasons


def build(reel_id: str) -> tuple[dict, list[str]]:
    plan = sb_mod.load(reel_id)
    if not plan.ok:
        raise RuntimeError("plan check failed:\n  " + "\n  ".join(plan.errors))
    root, out = plan.root, out_dir(reel_id)
    sb, src = plan.storyboard, plan.source
    timing = json.loads((out / "timing.json").read_text())
    validation = json.loads((out / "validation.json").read_text()) if (out / "validation.json").exists() else None
    video = out / "reel.mp4"
    video_sha = sha256(video) if video.exists() else None

    previous = json.loads((root / "manifest.json").read_text()) if (root / "manifest.json").exists() else {}
    score = None
    if (out / "render_error.txt").exists():
        status, editorial, reasons = "render_failed", "pending", [(out / "render_error.txt").read_text().strip()]
    elif not validation or not validation["passed"] or validation.get("video_sha256") != video_sha:
        status, editorial, reasons = "draft", "pending", ["no passing validation for the current render"]
    else:
        status, editorial, score, reasons = _review(root, video_sha)
    if previous.get("status") == "published" and status == "validated" and previous.get("generation", {}).get("video_sha256") == video_sha:
        status = "published"

    ffmpeg = subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True).stdout.split("\n")[0]
    kr = sb["key_result"]
    doc = {
        "reel_id": reel_id,
        "lineage_id": sb["lineage_id"],
        "title": sb["title"],
        "archetype": sb["narrative_archetype"],
        "paper": {
            "source_id": src["source_id"],
            "title": src["title"],
            "authors": src["authors"],
            "venue": src["venue"],
            "year": src["year"],
            "version": sb["paper_version"],
            "links": list(src["links"].values()),
        },
        "central_thesis": sb["central_thesis"],
        "one_sentence": sb["final_takeaway"],
        "key_finding": {"text": plan.claims[kr["claim_id"]]["claim"], "evaluation_context": kr["evaluation_context"], "claim_id": kr["claim_id"]},
        "material_limitation": sb["material_limitation"],
        "duration_seconds": timing["duration"],
        "resolution": f"{layout.PIXEL_WIDTH}x{layout.PIXEL_HEIGHT}",
        "frame_rate": layout.FRAME_RATE,
        "has_audio": timing["mode"] == "measured",
        "tags": sorted(set(sb.get("tags", [])) | {sb["narrative_archetype"]}),
        "assets": assets(reel_id),
        "storage": storage(),
        "transcript": sb["narration"],
        "generation": {
            "prompt_version": PROMPT_VERSION,
            "renderer": f"manim {version('manim')}",
            "python": platform.python_version(),
            "ffmpeg": ffmpeg,
            "rendered_at": datetime.fromtimestamp(video.stat().st_mtime, timezone.utc).isoformat(timespec="seconds") if video.exists() else "",
            "storyboard_sha256": sha256(root / "storyboard.json"),
            **({"video_sha256": video_sha} if video_sha else {}),
        },
        "status": status,
        "editorial_review": editorial,
        "review_score": score,
    }
    if validation:
        doc["validation"] = {"passed": validation["passed"], "visual_inspection": validation.get("visual_inspection", "unverified"), "checks": validation["checks"]}
    errors = list(Draft202012Validator(json.loads((SCHEMAS / "manifest.schema.json").read_text())).iter_errors(doc))
    if errors:
        raise RuntimeError(f"manifest invalid: {errors[0].message} at {list(errors[0].path)}")
    return doc, reasons


def write(reel_id: str) -> dict:
    doc, reasons = build(reel_id)
    for r in reasons:
        print(f"note: {r}")
    (reel_dir(reel_id) / "manifest.json").write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
    return doc

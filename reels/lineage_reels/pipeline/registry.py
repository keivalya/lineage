"""The reel registry, plan board, and storage operations.

- registry.json is generated from every library/<id>/manifest.json and committed. It is the one
  file the site and the deploy step read: which reels exist, which are shown, and the exact
  content-hashed assets each needs.
- plan.json lists the papers that should get reels, in batches. `status` derives each one's
  stage from the files on disk, so the plan never goes stale.
- Binaries live in one GitHub release (tag `reel-assets`), never in git history. `upload` sends a
  reel's master, web copy and poster there; the deploy workflow's fetch step pulls the web copy
  and poster of every shown reel into public/reels/ and checks their sha256.
"""

from __future__ import annotations

import json
import shutil
import subprocess

from jsonschema import Draft202012Validator

from ..paths import LIBRARY, PLAN, PUBLIC_REELS, REGISTRY, REPO, SCHEMAS
from . import manifest as manifest_mod

SHOWN = {"validated", "published"}


def build() -> dict:
    reels = []
    totals = {"reels": 0, "shown": 0, "web_bytes": 0, "poster_bytes": 0, "master_bytes": 0}
    for path in sorted(LIBRARY.glob("*/manifest.json")):
        m = json.loads(path.read_text())
        a = m["assets"]
        shown = m["status"] in SHOWN
        reels.append({
            "reel_id": m["reel_id"],
            "lineage_id": m["lineage_id"],
            "source_id": m["paper"]["source_id"],
            "title": m["title"],
            "paper_title": m["paper"]["title"],
            "year": m["paper"]["year"],
            "status": m["status"],
            "editorial_review": m["editorial_review"],
            "shown": shown,
            "duration_seconds": m["duration_seconds"],
            "archetype": m["archetype"],
            "tags": m["tags"],
            "one_sentence": m["one_sentence"],
            "key_finding": m["key_finding"]["text"],
            "evaluation_context": m["key_finding"]["evaluation_context"],
            "limitation": m["material_limitation"],
            "transcript": m["transcript"],
            "has_audio": m.get("has_audio", False),
            "review_score": m.get("review_score"),
            "rendered_at": m["generation"]["rendered_at"],
            "assets": {
                "master": {k: a["master"][k] for k in ("sha256", "bytes", "site", "release")},
                "web": {k: a["web"][k] for k in ("sha256", "bytes", "site", "release")},
                "poster": {k: a["poster"][k] for k in ("sha256", "bytes", "site", "release")},
                "captions_vtt": {**{k: a["captions_vtt"][k] for k in ("sha256", "bytes", "site", "release")}, "git": f"reels/library/{m['reel_id']}/captions.vtt"},
            },
        })
        totals["reels"] += 1
        totals["shown"] += shown
        totals["web_bytes"] += a["web"]["bytes"]
        totals["poster_bytes"] += a["poster"]["bytes"]
        totals["master_bytes"] += a["master"]["bytes"]
    doc = {"version": 1, "storage": manifest_mod.storage(), "totals": totals, "reels": reels}
    errors = list(Draft202012Validator(json.loads((SCHEMAS / "registry.schema.json").read_text())).iter_errors(doc))
    if errors:
        raise RuntimeError(f"registry invalid: {errors[0].message}")
    return doc


def write() -> dict:
    doc = build()
    REGISTRY.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
    return doc


def stage(reel_id: str) -> str:
    folder = LIBRARY / reel_id
    if (folder / "manifest.json").exists():
        return json.loads((folder / "manifest.json").read_text())["status"]
    if (folder / "out" / "reel.mp4").exists():
        return "rendered"
    if (folder / "storyboard.json").exists():
        return "storyboarded"
    if (folder / "evidence.json").exists():
        return "researched"
    return "planned"


def status() -> list[str]:
    plan = json.loads(PLAN.read_text())
    lines = []
    for batch in plan["batches"]:
        rows = [(r["reel_id"], stage(r["reel_id"]), r["archetype"]) for r in batch["reels"]]
        done = sum(1 for _, s, _ in rows if s in SHOWN)
        lines.append(f"{batch['id']}: {done}/{len(rows)} shown. {batch['goal']}")
        lines += [f"  {rid:<22} {s:<13} {arch}" for rid, s, arch in rows]
    planned = {r["reel_id"] for b in plan["batches"] for r in b["reels"]}
    extra = [p.name for p in LIBRARY.iterdir() if p.is_dir() and p.name not in planned]
    if extra:
        lines.append(f"not in plan.json: {', '.join(sorted(extra))}")
    return lines


def register(reel_id: str) -> str:
    """Copy a shown reel's served assets into public/reels/<id>/ for a local build or preview."""
    doc = manifest_mod.write(reel_id)
    if doc["status"] not in SHOWN:
        raise RuntimeError(f"{reel_id} is {doc['status']}; only validated reels are registered")
    folder = LIBRARY / reel_id
    target = PUBLIC_REELS / reel_id
    if target.exists():
        shutil.rmtree(target)
    target.mkdir(parents=True)
    for asset in doc["assets"].values():
        if asset["site"]:
            shutil.copy(folder / asset["file"], REPO / "public" / asset["site"].lstrip("/"))
    write()
    return f"registered {reel_id} in {target.relative_to(REPO)} and updated {REGISTRY.relative_to(REPO)}"


def upload(reel_id: str, *, confirm: bool) -> list[str]:
    """Send a reel's binaries to the storage release. Prints the commands unless confirmed."""
    doc = json.loads((LIBRARY / reel_id / "manifest.json").read_text())
    store = doc["storage"]
    staged = [(LIBRARY / reel_id / a["file"], a["release"]) for a in doc["assets"].values() if a["release"]]
    cmds = [
        ["gh", "release", "view", store["tag"], "--repo", store["repo"]],
        ["gh", "release", "create", store["tag"], "--repo", store["repo"], "--prerelease", "--title", "Reel assets", "--notes", "Binary assets for Lineage reels (master video, web copy, poster). Managed by the reel pipeline; names carry content hashes."],
    ]
    upload_cmd = ["gh", "release", "upload", store["tag"], "--repo", store["repo"], "--clobber"]
    if not confirm:
        return ["dry run (add --yes to upload):"] + [f"  {src.relative_to(REPO)} -> {store['repo']}@{store['tag']}/{name}" for src, name in staged]
    tmp = LIBRARY / reel_id / "out" / "release"
    tmp.mkdir(exist_ok=True)
    paths = []
    for src, name in staged:
        dest = tmp / name
        shutil.copy(src, dest)
        paths.append(str(dest))
    if subprocess.run(cmds[0], capture_output=True).returncode != 0:
        subprocess.run(cmds[1], check=True)
    subprocess.run(upload_cmd + paths, check=True)
    return [f"uploaded {len(paths)} assets to {store['repo']} release {store['tag']}"]

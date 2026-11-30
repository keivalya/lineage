"""Load a reel's plan (source, evidence ledger, storyboard) and check it before any rendering.

Schema validation catches shape errors; the cross-checks below catch the editorial ones the
contract cares about: timings that don't add up, narration over budget, claims with no ledger
entry, captions that drift from the narration, quotes over 15 words.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from jsonschema import Draft202012Validator

from ..paths import REPO, SCHEMAS, reel_dir

BEATS = ["hook", "problem", "core", "evidence", "implication"]
# Share of the reel each beat should take (contract §7), with slack.
BEAT_SHARE = {
    "hook": (0.06, 0.16),
    "problem": (0.10, 0.22),
    "core": (0.32, 0.50),
    "evidence": (0.14, 0.26),
    "implication": (0.10, 0.20),
}
WORDS_PER_SECOND = (2.0, 2.65)  # 120 to 159 wpm; the contract's 135-165 wpm is for speech
MAX_QUOTE_WORDS = 15
MAX_LABEL_WORDS = 7
MAX_CUE_CHARS_PER_SECOND = 20.0


def words(text: str) -> list[str]:
    return re.findall(r"[\w%.'’-]+", text)


def norm(text: str) -> str:
    return " ".join(text.split())


@dataclass
class Plan:
    reel_id: str
    root: Path
    source: dict
    evidence: dict
    storyboard: dict
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return not self.errors

    @property
    def claims(self) -> dict[str, dict]:
        return {c["id"]: c for c in self.evidence["claims"]}

    def scene(self, scene_id: str) -> dict:
        return next(s for s in self.storyboard["scenes"] if s["id"] == scene_id)


def _schema(name: str) -> Draft202012Validator:
    return Draft202012Validator(json.loads((SCHEMAS / f"{name}.schema.json").read_text()))


def _validate(plan: Plan, name: str, doc: dict) -> None:
    for err in sorted(_schema(name).iter_errors(doc), key=lambda e: list(e.path)):
        where = "/".join(str(p) for p in err.path) or "(root)"
        plan.errors.append(f"{name}.json {where}: {err.message}")


def load(reel_id: str) -> Plan:
    root = reel_dir(reel_id)
    read = lambda n: json.loads((root / n).read_text())  # noqa: E731
    plan = Plan(reel_id, root, read("source.json"), read("evidence.json"), read("storyboard.json"))
    _validate(plan, "evidence", plan.evidence)
    _validate(plan, "storyboard", plan.storyboard)
    if plan.ok:
        _cross_check(plan)
    return plan


def _cross_check(plan: Plan) -> None:
    sb, ev, src = plan.storyboard, plan.evidence, plan.source
    err, warn = plan.errors.append, plan.warnings.append

    # identity
    for doc, name in ((sb, "storyboard"), (ev, "evidence")):
        if doc["reel_id"] != plan.reel_id:
            err(f"{name}.json reel_id {doc['reel_id']!r} does not match folder {plan.reel_id!r}")
    if sb["paper_id"] != src["source_id"] or ev["paper_id"] != src["source_id"]:
        err("paper_id differs between source.json, storyboard.json and evidence.json")
    if sb["paper_version"] != ev["paper_version"]:
        err("storyboard and evidence pin different paper versions")

    # the reel must point at real catalog records
    source_ts = REPO / "data" / "sources" / f"{src['source_id']}.ts"
    if not source_ts.exists():
        err(f"source {src['source_id']} has no record at {source_ts.relative_to(REPO)}")
    else:
        text = source_ts.read_text()
        if src.get("arxiv") and src["arxiv"] not in text:
            err(f"source.json arxiv {src['arxiv']} does not match {source_ts.name}")
        if src["title"] not in text:
            err(f"source.json title does not match {source_ts.name}")
    kinds = ("models", "methods", "concepts", "foundations", "benchmarks", "datasets")
    if not any((REPO / "data" / k / f"{sb['lineage_id']}.ts").exists() for k in kinds):
        err(f"lineage_id {sb['lineage_id']} is not a model, method, concept or foundation in data/")

    # timings: contiguous, from 0 to the stated duration, in beat order
    scenes = sb["scenes"]
    ids = [s["id"] for s in scenes]
    if ids != BEATS:
        err(f"scenes must be {BEATS} in order, got {ids}")
    if abs(scenes[0]["start"]) > 1e-9:
        err("first scene must start at 0")
    for a, b in zip(scenes, scenes[1:]):
        if abs(a["end"] - b["start"]) > 1e-9:
            err(f"gap or overlap between {a['id']} ({a['end']}) and {b['id']} ({b['start']})")
    total = sb["duration_seconds"]
    if abs(scenes[-1]["end"] - total) > 1e-9:
        err(f"last scene ends at {scenes[-1]['end']}, duration_seconds is {total}")
    for s in scenes:
        if s["end"] <= s["start"]:
            err(f"scene {s['id']} ends before it starts")
            continue
        lo, hi = BEAT_SHARE.get(s["id"], (0, 1))
        share = (s["end"] - s["start"]) / total
        if not lo <= share <= hi:
            warn(f"scene {s['id']} takes {share:.0%} of the reel (contract range {lo:.0%}-{hi:.0%})")

    # narration: the sum of scenes, within the word budget, captions faithful to it
    joined = norm(" ".join(s["narration"] for s in scenes))
    if norm(sb["narration"]) != joined:
        err("storyboard narration is not the concatenation of the scene narrations")
    n = len(words(sb["narration"]))
    lo, hi = (round(total * r) for r in WORDS_PER_SECOND)
    if n > hi:
        err(f"narration has {n} words; budget for {total}s is {lo}-{hi}")
    elif n < lo:
        warn(f"narration has {n} words; budget for {total}s is {lo}-{hi}")
    for s in scenes:
        if norm(" ".join(s["caption_cues"])) != norm(s["narration"]):
            err(f"scene {s['id']}: caption_cues do not reproduce its narration exactly")
        for label in s["on_screen_text"]:
            if not 1 <= len(words(label)) <= MAX_LABEL_WORDS:
                err(f"scene {s['id']}: label {label!r} should be 1-{MAX_LABEL_WORDS} words")

    # claims: every referenced id exists; factual beats are grounded; quotes are short
    claims = plan.claims
    used: set[str] = set()
    for s in scenes:
        for cid in s["claim_ids"]:
            used.add(cid)
            if cid not in claims:
                err(f"scene {s['id']} cites {cid}, which is not in evidence.json")
        if s["id"] in ("problem", "core", "evidence") and not s["claim_ids"]:
            err(f"scene {s['id']} makes claims but cites none")
        if s["id"] == "evidence" and s["honesty"] != "reported":
            err("the evidence scene must show a reported result (honesty: reported)")
        if s["id"] != "evidence" and s["honesty"] == "reported" and not s["claim_ids"]:
            err(f"scene {s['id']} is marked reported but cites no claim")
    for cid in claims:
        cited_elsewhere = cid == sb["key_result"]["claim_id"] or f"({cid})" in sb["material_limitation"]
        if cid not in used and not cited_elsewhere:
            warn(f"claim {cid} is in the ledger but no scene cites it")
    for c in ev["claims"]:
        if len(words(c["supporting_excerpt"])) > MAX_QUOTE_WORDS:
            err(f"claim {c['id']}: excerpt longer than {MAX_QUOTE_WORDS} words")
        if c["source_id"] != src["source_id"]:
            other = REPO / "data" / "sources" / f"{c['source_id']}.ts"
            if not other.exists():
                err(f"claim {c['id']} cites {c['source_id']}, which has no record in data/sources/")
        if c["confidence"] == "low":
            err(f"claim {c['id']} has low confidence; low-confidence claims cannot ship")

    kr = sb["key_result"]
    if kr["claim_id"]:
        claim = claims.get(kr["claim_id"])
        if claim is None:
            err(f"key_result cites {kr['claim_id']}, which is not in evidence.json")
        elif claim["claim_type"] != "demonstrated":
            err("key_result must cite a demonstrated claim")
        if not kr["evaluation_context"]:
            err("key_result needs its evaluation context")

    # hooks: at least five considered, the chosen one listed and resolved
    chosen = [h for h in sb["hook_candidates"] if norm(h["text"]) == norm(sb["selected_hook"])]
    if not chosen:
        err("selected_hook is not one of hook_candidates")
    elif not chosen[0]["resolved_by_reel"]:
        err("selected hook is not resolved by the reel")
    elif chosen[0]["scores"]["truthfulness"] < 5:
        err("selected hook must score 5 on truthfulness")

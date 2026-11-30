"""Command line: python -m lineage_reels <command> <reel-id>

  check     validate source, evidence ledger and storyboard; narrate; build timing and captions
  render    render a low-resolution preview (out/preview.mp4)
  final     render the 1080x1920 reel and poster, then validate (Remotion reels render on an Explorer GPU)
  batch     final for several Remotion reels in one GPU job: batch <id> <id> ...
  validate  inspect out/reel.mp4: format, duration, empty frames, captions, layout; contact sheet
  manifest  write manifest.json from the plan, validation and review
  renditions  rebuild out/web.mp4 and out/poster.jpg from the archived master
  register  copy a validated reel's served assets into public/reels/<id>/ and refresh registry.json
  upload    send master, web copy and poster to the storage release (dry run unless --yes)
  patch     re-render corrupted frames found in out/video.mp4 as stills on a GPU, then finish
  index     regenerate registry.json from every manifest (no reel id)
  status    show the plan board: each planned reel's stage (no reel id)

Add --silent to check, render or final to skip narration and music (captions only).
"""

from __future__ import annotations

import sys
import warnings

warnings.filterwarnings("ignore", category=SyntaxWarning)


def main(argv: list[str]) -> int:
    silent = "--silent" in argv
    confirm = "--yes" in argv
    argv = [a for a in argv if a not in ("--silent", "--yes")]
    from .pipeline import manifest, registry, render, renditions, validate

    if argv in (["index"], ["status"]):
        if argv[0] == "index":
            doc = registry.write()
            t = doc["totals"]
            print(f"registry: {t['reels']} reels, {t['shown']} shown, web {t['web_bytes'] / 1e6:.1f} MB, masters {t['master_bytes'] / 1e6:.1f} MB")
        else:
            print("\n".join(registry.status()))
        return 0
    if argv and argv[0] == "patch-all" and len(argv) > 1:
        # Re-render every corrupted frame of several reels in one GPU job, then finish and validate each.
        from .paths import out_dir
        from .pipeline import frames, remote

        targets = {rid: sorted({n for g in frames.glitches(out_dir(rid) / "video.mp4") for n in range(g.first, g.last + 1)}) for rid in argv[1:]}
        print({k: v for k, v in targets.items() if v})
        if any(targets.values()):
            remote.patch(targets)
        ok = True
        for rid in argv[1:]:
            render.finish(rid)
            result = validate.validate(rid)
            bad = [c for c in result["checks"] if not c["ok"]]
            print(f"{rid}: {'validated' if result['passed'] else 'validation failed'}" + "".join(f"\n  FAIL {c['name']}: {c['detail']}" for c in bad))
            ok &= result["passed"]
        return 0 if ok else 1
    if argv and argv[0] == "batch" and len(argv) > 1:
        masters = render.render_studio(argv[1:], silent=silent)
        ok = True
        for rid in masters:
            result = validate.validate(rid)
            bad = [c for c in result["checks"] if not c["ok"]]
            print(f"{rid}: {'validated' if result['passed'] else 'validation failed'}" + "".join(f"\n  FAIL {c['name']}: {c['detail']}" for c in bad))
            ok &= result["passed"]
        return 0 if ok else 1
    commands = {"check", "render", "final", "finish", "patch", "validate", "manifest", "renditions", "register", "upload"}
    if len(argv) != 2 or argv[0] not in commands:
        print(__doc__)
        return 2
    command, reel_id = argv

    if command == "check":
        plan, timing = render.prepare(reel_id, silent=silent)
        for w in plan.warnings:
            print(f"warning: {w}")
        print(f"ok: {reel_id}, {timing['duration']:.2f}s, {len(timing['cues'])} cues, timing {timing['mode']}")
        return 0
    if command == "render":
        print(render.render(reel_id, "preview", silent=silent))
        return 0
    if command == "final":
        from .pipeline import studio

        path = render.render_studio([reel_id], silent=silent)[reel_id] if studio.has_studio(reel_id) else render.render(reel_id, "final", silent=silent)
        print(path)
        command = "validate"
    if command == "patch":
        from .paths import out_dir
        from .pipeline import frames, remote

        found = frames.glitches(out_dir(reel_id) / "video.mp4")
        targets = sorted({n for g in found for n in range(g.first, g.last + 1)})
        if targets:
            remote.patch({reel_id: targets})
        command = "finish"
    if command == "finish":  # re-mux and re-encode from an already fetched out/video.mp4
        print(render.finish(reel_id))
        command = "validate"
    if command == "validate":
        result = validate.validate(reel_id)
        for c in result["checks"]:
            print(f"{'pass' if c['ok'] else 'FAIL'}  {c['name']}: {c['detail']}")
        print("validated" if result["passed"] else "validation failed")
        return 0 if result["passed"] else 1
    if command == "manifest":
        doc = manifest.write(reel_id)
        print(f"{reel_id}: status {doc['status']}, editorial review {doc['editorial_review']}")
        return 0
    if command == "renditions":
        from .paths import out_dir

        print(renditions.build(out_dir(reel_id)))
        return 0
    if command == "register":
        print(registry.register(reel_id))
        return 0
    if command == "upload":
        print("\n".join(registry.upload(reel_id, confirm=confirm)))
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

"""Render Remotion reels on Northeastern Explorer and bring the results home.

1. hpc/snapshot.sh syncs an immutable, content-hashed copy of the code and props to /scratch.
2. One GPU job (hpc/render.sbatch) renders every requested reel: silent video plus poster.
3. The video and poster are copied back to library/<id>/out/; the pipeline muxes the measured audio
   mix, builds the renditions and validates.
The CPU dry run (hpc/setup.sbatch) must have passed for the snapshot's lockfile first.
"""

from __future__ import annotations

import subprocess
import time
from pathlib import Path

from ..paths import REELS, out_dir

HPC = REELS / "hpc"


def _config() -> dict:
    cfg = {}
    for line in (HPC / "config.sh").read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            cfg[k.strip()] = v.strip()
    return cfg


def rsync(src: str, dest: str, retries: int = 4) -> None:
    """Copy from the login node; retries on dropped connections (exit 255), like ssh()."""
    for attempt in range(retries):
        done = subprocess.run(["rsync", "-a", src, dest])
        if done.returncode == 0:
            return
        if done.returncode != 255 or attempt == retries - 1:
            raise subprocess.CalledProcessError(done.returncode, ["rsync", "-a", src, dest])
        time.sleep(5 * (attempt + 1))


def ssh(cmd: str, retries: int = 4, **kw) -> str:
    """Run a command on the login node; retries because login nodes occasionally drop connections."""
    cfg = _config()
    for attempt in range(retries):
        done = subprocess.run(["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=20", cfg["REMOTE"], cmd], capture_output=True, text=True, **kw)
        if done.returncode == 0:
            return done.stdout.strip()
        if done.returncode != 255 or attempt == retries - 1:
            raise RuntimeError(f"ssh {cmd!r} failed ({done.returncode}): {done.stderr.strip()[:300]}")
        time.sleep(5 * (attempt + 1))
    raise AssertionError("unreachable")


def snapshot() -> str:
    done = subprocess.run([str(HPC / "snapshot.sh")], capture_output=True, text=True)
    if done.returncode != 0:
        raise RuntimeError(f"snapshot failed: {done.stderr.strip()[-400:]}")
    return done.stdout.strip().splitlines()[-1]


MINUTES_PER_REEL = 11  # slowest measured: ~9.5 min per reel on a V100-PCIe node (about 2 min on SXM2, T4, H200)


def time_limit(n_reels: int) -> str:
    """A wall-clock request that fits the batch on the slowest GPU type seen, within the partition's 8 h."""
    minutes = min(5 + MINUTES_PER_REEL * n_reels, 8 * 60)
    return f"{minutes // 60:02d}:{minutes % 60:02d}:00"


def submit(snap: str, reel_ids: list[str]) -> str:
    return ssh(f"sbatch --parsable --time={time_limit(len(reel_ids))} {snap}/reels/hpc/render.sbatch {snap} {' '.join(reel_ids)}").split(";")[0]


def wait(job: str, poll: int = 30, limit: int = 3 * 3600) -> str:
    """Block until the job leaves the queue; returns its final state."""
    t0 = time.time()
    last = ""
    while time.time() - t0 < limit:
        state = ssh(f"sacct -j {job} -X -n -o State | head -1").strip() or "PENDING"
        if state != last:
            print(f"job {job}: {state}", flush=True)
            last = state
        if state.split()[0] in ("COMPLETED", "FAILED", "CANCELLED", "TIMEOUT", "OUT_OF_MEMORY", "NODE_FAIL"):
            return state.split()[0]
        time.sleep(poll)
    raise TimeoutError(f"job {job} still {last} after {limit}s")


def fetch(snap: str, reel_id: str) -> Path:
    cfg = _config()
    out = out_dir(reel_id)
    remote = f"{cfg['ROOT']}/renders/{Path(snap).name}/{reel_id}/"
    rsync(f"{cfg['REMOTE']}:{remote}", str(out) + "/")
    return out / "video.mp4"


def log(job: str) -> str:
    cfg = _config()
    return ssh(f"tail -40 {cfg['ROOT']}/logs/reels-render-{job}.out; seff {job} 2>/dev/null | tail -8")


def render(reel_ids: list[str]) -> dict[str, Path]:
    snap = snapshot()
    print(f"snapshot {snap}", flush=True)
    job = submit(snap, reel_ids)
    print(f"submitted GPU job {job} for {', '.join(reel_ids)}", flush=True)
    state = wait(job)
    print(log(job))
    if state != "COMPLETED":
        raise RuntimeError(f"GPU job {job} ended {state}")
    return {rid: fetch(snap, rid) for rid in reel_ids}


def patch(targets: dict[str, list[int]]) -> None:
    """Re-render the given frames of each reel as stills in one GPU job; fetch them to out/patch/f<N>.png."""
    cfg = _config()
    snap = snapshot()
    specs = " ".join(f"{rid}={','.join(map(str, frames))}" for rid, frames in targets.items() if frames)
    job = ssh(f"sbatch --parsable {snap}/reels/hpc/patch.sbatch {snap} {specs}").split(";")[0]
    print(f"submitted GPU patch job {job}: {specs}", flush=True)
    state = wait(job)
    print(ssh(f"tail -8 {cfg['ROOT']}/logs/reels-patch-{job}.out; seff {job} 2>/dev/null | tail -4"))
    if state != "COMPLETED":
        raise RuntimeError(f"patch job {job} ended {state}")
    for rid in targets:
        dest = out_dir(rid) / "patch"
        dest.mkdir(exist_ok=True)
        rsync(f"{cfg['REMOTE']}:{cfg['ROOT']}/renders/{Path(snap).name}/{rid}/patch/", str(dest) + "/")

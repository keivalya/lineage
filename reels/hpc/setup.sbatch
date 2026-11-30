#!/usr/bin/env bash
#SBATCH --job-name=reels-setup
#SBATCH --partition=short
#SBATCH --account=cs7180.202630
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=00:30:00
#SBATCH --output=/scratch/pandya.kei/lineage/logs/%x-%j.out
# CPU dry run before any GPU job: container, studio packages, bundle, one probe still and one reel
# frame with software GL. Fails cheaply if anything is missing.
set -euo pipefail
SNAP=${1:?snapshot path}
source "$SNAP/reels/hpc/config.sh"; source "$SNAP/reels/hpc/lib.sh"
export APPTAINER_CACHEDIR=$ROOT/apptainer-cache
mkdir -p "$(dirname "$SIF")" "$APPTAINER_CACHEDIR" "$ROOT/work" "$ROOT/envs" "$ROOT/pnpm-store"
[ -f "$SIF" ] || apptainer pull "$SIF" "$IMAGE"
WORK=$(workdir "$SNAP")
cd "$WORK/reels/studio" && mkdir -p out
apptainer exec --bind "$ROOT" "$SIF" bash -lc "
  set -e
  npx remotion still src/index.ts probe-bloom out/probe-cpu.png --gl=swangle --browser-executable=$CHROME_CPU --log=error
  npx remotion still src/index.ts diffusion-policy out/dp-frame-cpu.png --frame=288 --public-dir=$WORK/reels/library/diffusion-policy/out --gl=swangle --browser-executable=$CHROME_CPU --log=error
  ls -la out/
"
mkdir -p "$ROOT/renders/$(basename "$SNAP")" && cp out/*.png "$ROOT/renders/$(basename "$SNAP")/"
echo "setup ok"

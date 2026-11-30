#!/usr/bin/env bash
#SBATCH --job-name=reels-patch
#SBATCH --partition=gpu
#SBATCH --account=cs7180.202630
#SBATCH --gres=gpu:1
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=00:20:00
#SBATCH --output=/scratch/pandya.kei/lineage/logs/%x-%j.out
# Re-render individual frames of a reel as stills, to replace corrupted frames found in a render.
# Usage: patch.sbatch SNAP REEL_ID=FRAME[,FRAME...] [REEL_ID=FRAMES ...]   (one job for every reel)
set -euo pipefail
SNAP=${1:?snapshot}; shift
source "$SNAP/reels/hpc/config.sh"; source "$SNAP/reels/hpc/lib.sh"
WORK=$(workdir "$SNAP")
BINDS="--bind $ROOT"
[ -d /usr/share/glvnd/egl_vendor.d ] && BINDS="$BINDS --bind /usr/share/glvnd/egl_vendor.d:/usr/share/glvnd/egl_vendor.d:ro"
GL="--gl=angle-egl --chrome-mode=chrome-for-testing --browser-executable=$CHROME_GPU"
cd "$WORK/reels/studio"
for spec in "$@"; do
  ID=${spec%%=*}; FRAMES=${spec#*=}
  OUT=$ROOT/renders/$(basename "$SNAP")/$ID/patch
  mkdir -p "$OUT"
  printf "import type React from 'react'\nimport R0 from '../../../library/%s/studio/Reel'\nexport const reels: { id: string; component: React.FC<any> }[] = [{ id: '%s', component: R0 }]\n" "$ID" "$ID" > src/generated/reels.ts
  apptainer exec --nv $BINDS "$SIF" bash -lc "
    set -e
    rm -rf build && npx remotion bundle src/index.ts --out-dir=build --public-dir=$WORK/reels/library/$ID/out --log=error
    for n in \$(echo $FRAMES | tr ',' ' '); do
      npx remotion still build $ID $OUT/f\$n.png --frame=\$n $GL --log=error
    done
  "
  echo "patched $ID: $FRAMES"
done
echo "patch ok"

#!/usr/bin/env bash
#SBATCH --job-name=reels-render
#SBATCH --partition=gpu
#SBATCH --account=cs7180.202630
#SBATCH --gres=gpu:1
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=00:50:00
#SBATCH --output=/scratch/pandya.kei/lineage/logs/%x-%j.out
# Render one or more reels on one GPU: silent video (audio is muxed afterwards by the pipeline) and
# the poster still. Batches reels so container start-up and bundling are paid once.
# Concurrency 2: corrupted frames appeared at 4 tabs per GPU (job 12243023).
# Sized from a measured run (job 12242289: 127 s per reel on a V100, 4.8 GB RSS, 18% of 8 cores).
# --time here is only a default: remote.submit passes one sized to the batch, since a V100-PCIe node
# took ~9 min per reel (job 12246389, 44 min for five).
set -euo pipefail
SNAP=${1:?snapshot path}; shift
source "$SNAP/reels/hpc/config.sh"; source "$SNAP/reels/hpc/lib.sh"
OUT=$ROOT/renders/$(basename "$SNAP")
WORK=$(workdir "$SNAP")
mkdir -p "$OUT"
BINDS="--bind $ROOT"
[ -d /usr/share/glvnd/egl_vendor.d ] && BINDS="$BINDS --bind /usr/share/glvnd/egl_vendor.d:/usr/share/glvnd/egl_vendor.d:ro"
GL="--gl=angle-egl --chrome-mode=chrome-for-testing --browser-executable=$CHROME_GPU"
cd "$WORK/reels/studio"
# Bundle only the reels this job renders, so another reel's work in progress can't break it.
{
  echo "import type React from 'react'"
  i=0; for id in "$@"; do echo "import R$i from '../../../library/$id/studio/Reel'"; i=$((i+1)); done
  echo "export const reels: { id: string; component: React.FC<any> }[] = ["
  i=0; for id in "$@"; do echo "  { id: '$id', component: R$i },"; i=$((i+1)); done
  echo "]"
} > src/generated/reels.ts
apptainer exec --nv $BINDS "$SIF" bash -lc "
  set -e
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
  npx remotion gpu $GL 2>&1 | grep -iE 'webgl|gpu|angle|renderer|vendor|hardware|software' | head -25 || true
  for id in $*; do
    mkdir -p $OUT/\$id
    start=\$(date +%s)
    npx remotion render src/index.ts \$id $OUT/\$id/video.mp4 --public-dir=$WORK/reels/library/\$id/out $GL --muted --concurrency=${CONCURRENCY:-2} --codec=h264 --crf=16 --pixel-format=yuv420p --log=info
    npx remotion still src/index.ts \$id-poster $OUT/\$id/poster.png --public-dir=$WORK/reels/library/\$id/out $GL --log=error
    echo \"rendered \$id in \$((\$(date +%s)-start))s\"
  done
"
echo "render ok: $OUT"

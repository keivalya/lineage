# Helpers for reel jobs. Sourced inside sbatch scripts after config.sh.
# workdir SNAP -> prints a writable copy of the snapshot with the studio's packages linked in.
workdir() {
  local snap=$1 lock env work
  lock=$(sha256sum "$snap/reels/studio/pnpm-lock.yaml" | cut -c1-12)
  env=$ROOT/envs/$lock
  if [ ! -d "$env/node_modules" ]; then
    mkdir -p "$env.partial"
    cp "$snap/reels/studio/package.json" "$snap/reels/studio/pnpm-lock.yaml" "$snap/reels/studio/pnpm-workspace.yaml" "$env.partial/"
    apptainer exec --bind "$ROOT" "$SIF" bash -lc "cd $env.partial && npx -y pnpm@12.23.0 config set store-dir $ROOT/pnpm-store --location project && npx -y pnpm@12.23.0 install --frozen-lockfile" >&2
    rm -rf "$env" && mv "$env.partial" "$env"
  fi
  work=$ROOT/work/$(basename "$snap")-$SLURM_JOB_ID
  rm -rf "$work" && mkdir -p "$work" && cp -r "$snap/." "$work/" && chmod -R u+w "$work"
  ln -sfn "$env/node_modules" "$work/reels/studio/node_modules"
  echo "$work"
}

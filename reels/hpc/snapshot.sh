#!/usr/bin/env bash
# Sync an immutable snapshot of what reel jobs need to $ROOT/snapshots/<hash>/ and print its path.
# Jobs only ever run from a snapshot, so code can keep changing locally while jobs are queued.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
source "$here/config.sh"
# Login nodes occasionally drop a connection; retry each remote step.
rssh() { local i; for i in 1 2 3 4; do ssh -o BatchMode=yes -o ConnectTimeout=20 "$REMOTE" "$@" && return 0; sleep $((i * 5)); done; return 1; }
cd "$repo"
list=$(mktemp)
{
  find reels -type f \
    -not -path 'reels/.venv/*' -not -path 'reels/.cache/*' -not -path 'reels/studio/node_modules/*' \
    -not -path 'reels/studio/out/*' -not -path '*/__pycache__/*' -not -path 'reels/.pytest_cache/*' \
    -not -path 'reels/library/*/out/*' -not -name '.DS_Store'
  find reels/library -path '*/out/props.json' -o -path '*/out/clips/*' -type f
  ls src/styles/fonts/*.woff2 src/styles/fonts/OFL.txt src/styles/tokens.css
} | sort -u > "$list"
hash=$(tar -cf - -T "$list" 2>/dev/null | shasum -a 256 | cut -c1-12)
dest="$ROOT/snapshots/$hash"
if rssh "test -d $dest"; then
  echo "$dest"; rm "$list"; exit 0
fi
rssh "rm -rf $dest.partial; mkdir -p $dest.partial"
for i in 1 2 3; do rsync -a --files-from="$list" "$repo/" "$REMOTE:$dest.partial/" && break; sleep $((i * 5)); done
rssh "chmod -R a-w $dest.partial && mv $dest.partial $dest"
rm "$list"
echo "$dest"

#!/usr/bin/env bash
# Builds the release bundle of the checked-out commit. Usage: .github/scripts/bundle.sh <output.tar.gz>
set -euo pipefail

output=$(realpath -m "${1:?give the output file}")
cd "$(dirname "$0")/../.."
stage=$(mktemp -d)
world=$(mktemp -d)
trap 'rm -rf "$stage" "$world"' EXIT

git rev-parse HEAD > "$stage/commit"

# A page may be swapped under a running server only while this stays the same.
git rev-parse HEAD:backend HEAD:frontend/src/net/protocol.ts | sha256sum | cut -d ' ' -f 1 > "$stage/needs-restart"

(
  cd backend
  CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags '-s -w' -o "$stage/server" ./cmd/server
  # Without the commit stamped into it, so it is byte for byte the same until its own code or Go changes: a release restarts
  # the front desk, and drops everybody for a moment, only when it differs.
  CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -buildvcs=false -ldflags '-s -w' -o "$stage/front" ./cmd/front
) &
programs=$!

# Packages' own install scripts are not needed, and are the usual way in for a bad one.
(
  cd frontend
  npm ci --ignore-scripts --no-audit --no-fund
  # Only maps that have been published go into a release, never what happens to be in this checkout's own folder. Without --all a release
  # goes out without the flights, and nothing else would say so.
  node tools/world/fetch.mjs --all --to "$world/maps"
  WORLD_DIR="$world/maps" npm run build -- --outDir "$stage/page" --emptyOutDir
)
wait "$programs"
node frontend/tools/world/bundleSize.mjs "$stage"

tar --create --gzip --file "$output" --directory "$stage" \
  --sort=name --owner=0 --group=0 --numeric-owner server front page commit needs-restart

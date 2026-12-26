#!/usr/bin/env bash
# Builds the release bundle of the checked-out commit. Usage: .github/scripts/bundle.sh <output.tar.gz>
set -euo pipefail

output=$(realpath -m "${1:?give the output file}")
cd "$(dirname "$0")/../.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

git rev-parse HEAD > "$stage/commit"

# A page may be swapped under a running server only while this stays the same.
git rev-parse HEAD:backend HEAD:frontend/src/net/protocol.ts | sha256sum | cut -d ' ' -f 1 > "$stage/needs-restart"

(
  cd backend
  CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -trimpath -ldflags '-s -w' -o "$stage/server" ./cmd/server
) &
server=$!

# Packages' own install scripts are not needed, and are the usual way in for a bad one.
(
  cd frontend
  npm ci --ignore-scripts --no-audit --no-fund
  npm run build -- --outDir "$stage/page" --emptyOutDir
)
wait "$server"

tar --create --gzip --file "$output" --directory "$stage" \
  --sort=name --owner=0 --group=0 --numeric-owner server page commit needs-restart

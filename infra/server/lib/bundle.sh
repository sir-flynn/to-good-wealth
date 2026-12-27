# shellcheck shell=bash
# Fetches and checks bundles. Needs lib/common.sh. What is in a bundle came from the build, so it is unpacked with
# suspicion: a link inside it could otherwise make root copy a private file into the public page.

MAX_UNPACKED_BYTES=500000000

# fetch_bundle COMMIT DIRECTORY unpacks the stored bundle, or fails without touching anything else.
fetch_bundle() {
  local commit=$1 into=$2 archive=$2.tar.gz stored actual
  stored=$(aws s3api get-object --bucket "$BUCKET" --key "bundles/$commit.tar.gz" --checksum-mode ENABLED \
    --query ChecksumSHA256 --output text "$archive") || die "Could not fetch the bundle for $commit"
  actual=$(openssl dgst -sha256 -binary "$archive" | base64)
  [ "$stored" = "$actual" ] || die "The bundle for $commit does not match its stored checksum"
  check_contents "$archive"
  mkdir "$into"
  # --touch, because browsers ask "changed since?" and every build may carry the same dates.
  tar -xzf "$archive" -C "$into" --no-same-owner --no-same-permissions --touch
  rm "$archive"
  check_layout "$commit" "$into"
}

check_contents() {
  local listing
  listing=$(tar -tvzf "$1") || die 'The bundle is not a readable archive'
  if grep -qv '^[-d]' <<<"$listing"; then
    die 'The bundle holds something other than plain files and folders'
  fi
  awk -v most="$MAX_UNPACKED_BYTES" '{ total += $3 } END { exit total > most }' <<<"$listing" ||
    die 'The bundle is too large once unpacked'
}

check_layout() {
  local commit=$1 dir=$2 unexpected
  unexpected=$(find "$dir" -mindepth 1 -maxdepth 1 \
    ! -name server ! -name front ! -name page ! -name commit ! -name needs-restart)
  [ -z "$unexpected" ] || die 'The bundle holds unexpected files'
  [ -f "$dir/server" ] && [ -f "$dir/page/index.html" ] || die 'The bundle has no server or no page'
  [ -f "$dir/front" ] ||
    die "The bundle for $commit is from before releases ran side by side, and has no front desk. Choose a newer commit"
  [ "$(cat "$dir/commit")" = "$commit" ] || die 'The bundle was built from another commit'
  grep -Eqx '[0-9a-f]{64}' "$dir/needs-restart" || die 'The bundle does not say when it needs a restart'
  chown -R root:root "$dir"
  find "$dir" -type d -exec chmod 755 {} +
  find "$dir" -type f -exec chmod 644 {} +
  chmod 755 "$dir/server" "$dir/front"
}

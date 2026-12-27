# shellcheck shell=bash
# Builds pretend releases and runs pretend servers. Needs $here, $infra and $work from rehearse.sh.
# shellcheck disable=SC2154,SC2016 # those three, and ${...} that belongs to the template

IMAGE=tgw-rehearsal
NETWORK=tgw-rehearsal
machines=()

build_servers() {
  (
    cd "$infra/../backend" || exit
    export CGO_ENABLED=0
    go build -trimpath -ldflags '-s -w' -o "$work/server" ./cmd/server
    go build -trimpath -buildvcs=false -ldflags '-s -w' -o "$work/front" ./cmd/front
  )
}

# commit_of LETTER makes a recognisable commit.
commit_of() { printf '%040d' 0 | tr 0 "$1"; }

# make_bundle LETTER PAGE_TEXT NEEDS_RESTART_LETTER [SERVER_FILE [FRONT_FILE]] stores a release the way GitHub does, with its checksum.
make_bundle() {
  local commit dir=$work/bundle-$1 key
  commit=$(commit_of "$1")
  mkdir -p "$dir/page/audio" "$dir/page/assets"
  echo "<title>$2</title><script src=/assets/$1.js></script>" >"$dir/page/index.html"
  echo "// $2" >"$dir/page/assets/$1.js"
  echo "$2 tune" >"$dir/page/audio/tune.mp3"
  echo "{\"tune\":\"$1\"}" >"$dir/page/audio/manifest.json"
  cp "${4:-$work/server}" "$dir/server"
  cp "${5:-$work/front}" "$dir/front"
  chmod 755 "$dir/server" "$dir/front"
  echo "$commit" >"$dir/commit"
  printf '%064d\n' 0 | tr 0 "$3" >"$dir/needs-restart"
  store_bundle "$1"
}

store_bundle() {
  key=$work/fake/bucket/bundles/$(commit_of "$1").tar.gz
  (cd "$work/bundle-$1" && tar -czf "$key" -- *)
  openssl dgst -sha256 -binary "$key" | base64 >"$key.sha256"
}

# from_template turns the user data and the release document in game.yaml into scripts, so the real ones are rehearsed.
from_template() {
  local hash=$1
  awk '/^          - \|$/ { on = 1; next } /^          - \{ Bucket/ { on = 0 } on { sub(/^            /, ""); print }' "$infra/game.yaml" |
    sed -e 's/${AWS::Region}/eu-west-2/g' -e 's/${AWS::StackName}/tgw-game/g' -e 's/${Bucket}/tgw-releases/g' \
      -e 's/${DomainName}/game.test/g' -e "s/\${ServerFilesHash}/$hash/g" >"$work/fake/user-data.sh"
  awk '/runCommand:$/ { on = 1; next } on && /^$/ { exit } on' "$infra/game.yaml" |
    sed -n "s/^ *- '\(.*\)'$/\1/p" >"$work/fake/release-document.sh"
  if ! grep -q install.sh "$work/fake/user-data.sh" || ! grep -q bin/release "$work/fake/release-document.sh"; then
    echo 'Could not read the scripts out of game.yaml' >&2
    exit 1
  fi
}

# start_machine NAME [FILE CONTENT]... starts a bare server, after changing files under /fake.
start_machine() {
  local name=$1
  shift
  machines+=("$name")
  # The rights systemd needs for its sandboxes, and SYS_PTRACE to look inside one, on a network with no way out.
  docker create --quiet --name "$name" --network "$NETWORK" --add-host game.test:127.0.0.2 \
    --cgroupns private --security-opt seccomp=unconfined --security-opt apparmor=unconfined \
    --security-opt writable-cgroups=true --cap-add SYS_ADMIN --cap-add NET_ADMIN --cap-add BPF --cap-add SYS_RESOURCE \
    --cap-add SYS_PTRACE \
    --tmpfs /run --tmpfs /tmp "$IMAGE" >/dev/null
  rm -rf "${work:?}/$name"
  cp -R "$work/fake" "$work/$name"
  while [ $# -gt 0 ]; do
    printf '%s' "$2" >"$work/$name/$1"
    shift 2
  done
  docker cp --quiet "$work/$name" "$name:/fake"
  docker start "$name" >/dev/null
}

stop_machines() {
  [ ${#machines[@]} -eq 0 ] || docker rm --force --volumes "${machines[@]}" >/dev/null 2>&1
  docker network rm "$NETWORK" >/dev/null 2>&1
}

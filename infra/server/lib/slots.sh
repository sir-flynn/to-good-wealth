# shellcheck shell=bash
# Two releases can run side by side, in slots "a" and "b". One of them is current and gets every new game. The other is the
# older release, "retired", which stays only until its games are over. Needs lib/common.sh and lib/health.sh.
#
#   /srv/tgw/a, /srv/tgw/b   links to the release in each slot. No link, no release
#   /srv/tgw/current         the letter of the current slot, which the front desk reads for each visitor
# shellcheck disable=SC2034 # used by the scripts that source this

CURRENT=$GAME_ROOT/current
FRONT_PROGRAM=$GAME_ROOT/front/front
FRONT_UNIT=tgw-front.service
RETIRED_FOR=21600 # the most a retired release gets: 6 hours
WARN_BEFORE=600

unit_of() { echo "tgw-game@$1.service"; }
running() { systemctl is-active --quiet "$(unit_of "$1")"; }
main_pid() { systemctl show "$(unit_of "$1")" --property MainPID --value; }
other_slot() { if [ "$1" = a ]; then echo b; else echo a; fi; }

current_slot() {
  local slot
  slot=$(cat "$CURRENT" 2>/dev/null) && [[ $slot =~ ^[ab]$ ]] && echo "$slot"
}

# switch_to SLOT sends every new visitor there from the next request on.
switch_to() {
  echo "$1" >"$RUN/current" && put_file "$RUN/current" "$CURRENT"
}

# put_in_slot SLOT DIRECTORY
put_in_slot() {
  ln --symbolic --no-dereference --force "$2" "$GAME_ROOT/$1.next" &&
    mv --no-target-directory "$GAME_ROOT/$1.next" "$GAME_ROOT/$1"
}

# close_slot SLOT ends whatever games are left there, and frees the slot and its disk space.
close_slot() {
  systemctl stop "$(unit_of "$1")" &&
    rm -f "$GAME_ROOT/$1" "$(retired_file "$1")" "$RUN/watchdog-$1" &&
    sweep_releases
}

# sweep_releases deletes every release that is in neither slot. Older ones are fetched again when wanted.
sweep_releases() {
  find "$GAME_ROOT/releases" -mindepth 1 -maxdepth 1 \
    ! -path "$(readlink "$GAME_ROOT/a")" ! -path "$(readlink "$GAME_ROOT/b")" -exec rm -rf {} +
}

# players prints "idle", "busy ROOMS CONNECTIONS" or "unknown", for both slots together. A slot that is not running has
# nobody in it, but one that runs and does not answer might.
players() {
  local slot answer rooms=0 connections=0
  for slot in a b; do
    running "$slot" || continue
    answer=$(activity "$slot") || { echo unknown; return; }
    rooms=$((rooms + ${answer% *})) connections=$((connections + ${answer#* }))
  done
  if [ "$rooms" -eq 0 ] && [ "$connections" -eq 0 ]; then echo idle; else echo "busy $rooms $connections"; fi
}

# ---- The bucket's "current" object names the bundle that a new server installs. It follows what is live here, and nothing
# here depends on it. This file holds the commit that the bucket was last told, so that a missed update shows without
# asking the bucket, where deploy.sh may have named another on purpose.
POINTER=$STATE/pointer

recorded_commit() { cat "$POINTER" 2>/dev/null || true; }

record_commit() { echo "$1" >"$RUN/pointer" && put_file "$RUN/pointer" "$POINTER"; }

# move_pointer COMMIT tries once, for 20 seconds at most. The file goes first, because an attempt that seems to fail, or is
# cut off, may have got through all the same.
move_pointer() {
  rm -f "$POINTER" &&
    printf '%s' "$1" >"$RUN/pointer-body" &&
    timeout 20 aws s3api put-object --bucket "$BUCKET" --key current --body "$RUN/pointer-body" --content-type text/plain \
      --cli-connect-timeout 5 --cli-read-timeout 10 >/dev/null &&
    record_commit "$1"
}

# ---- The retired release. Its file holds the time it must close by, whether its players have been warned, and the process
# that was told to send its tables on: a server that has restarted since needs telling again.

retired_file() { echo "$STATE/retired-$1"; }

save_retired() {
  local slot=$1
  shift
  echo "$*" >"$RUN/retired" && put_file "$RUN/retired" "$(retired_file "$slot")"
}

# send_tables_on SLOT makes finished tables there play their next game on the other slot. It prints the process it told.
send_tables_on() {
  local pid
  pid=$(main_pid "$1") &&
    tell "$1" retire "{\"to\":\"$(slot_setting "$(other_slot "$1")" CONTROL)\"}" &&
    echo "$pid"
}

# retire SLOT starts its last hours. If the server does not hear of it now, bin/close-retired tells it within the minute.
retire() {
  local told
  told=$(send_tables_on "$1") || told=''
  save_retired "$1" "$(($(date +%s) + RETIRED_FOR)) no $told"
}

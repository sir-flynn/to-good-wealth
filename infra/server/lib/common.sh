# shellcheck shell=bash
# Sourced by every script in bin/: where things live, logging, and the lock that keeps the scripts out of each other's way.
# shellcheck disable=SC2034 # used by the scripts that source this

GAME_ROOT=/srv/tgw                # releases/<commit>-<time>, and what lib/slots.sh and the front desk keep here
GAME_ENV=/etc/tgw/game.env        # settings and the origin key, for the game servers and the front desk
STATE=/var/lib/tgw                # survives a reboot
RUN=/run/tgw                      # does not
OPS_LOG=/var/log/tgw/ops.log

umask 022
mkdir -p "$GAME_ROOT/releases" "$GAME_ROOT/front" "$STATE" /var/log/tgw
# For root only: anybody who can open the lock file, even just to read it, can hold the lock for ever.
install -d -m 700 "$RUN"

set -a
# shellcheck source=/dev/null # written by user data
. /etc/tgw/host.env
set +a

# log LEVEL MESSAGE [KEY JSON_VALUE]... writes one JSON line for CloudWatch, and the message for whoever is watching.
log() {
  local level=$1 message=$2 extra=''
  shift 2
  while [ $# -gt 0 ]; do
    extra+=",\"$1\":$2"
    shift 2
  done
  printf '{"time":"%s","level":"%s","msg":"%s"%s}\n' "$(date -u +%FT%TZ)" "$level" "$(tr -d '"\\[:cntrl:]' <<<"$message")" "$extra" >>"$OPS_LOG"
  printf '%s\n' "$message"
}

die() {
  log ERROR "$1" >&2
  exit 1
}

# take_lock SECONDS fails if a release, update, restart or hold is still under way after that long.
take_lock() {
  exec 9>"$RUN/lock"
  flock --wait "$1" 9
}

# put_file FROM TO replaces a file in one step, so nobody ever reads half of it, even after a power cut.
put_file() {
  local temporary
  temporary=$(dirname "$2")/.new-$$
  mkdir -p "$(dirname "$2")" && cp "$1" "$temporary" && sync "$temporary" && mv --force "$temporary" "$2"
}

# The hold file, written by bin/hold while deploy.sh runs, holds the time it lapses and whether the game is stopped.
hold_active() {
  local until
  [ -r "$STATE/hold" ] && read -r until _ <"$STATE/hold" && [ "$until" -gt "$(date +%s)" ]
}

hold_stopped_game() {
  hold_active && grep -q ' stopped$' "$STATE/hold"
}

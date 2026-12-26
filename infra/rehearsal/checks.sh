# shellcheck shell=bash
# Says what is being checked, and stops at the first thing that is wrong.

step() { printf '\n== %s\n' "$*"; }

check() {
  local what=$1
  shift
  if "$@"; then
    printf '   ok    %s\n' "$what"
  else
    printf '   WRONG %s\n' "$what"
    exit 1
  fi
}

not() { ! "$@"; }

# within SECONDS COMMAND... waits for something to become true.
within() {
  local end=$((SECONDS + $1))
  shift
  until "$@"; do
    [ "$SECONDS" -lt "$end" ] || return 1
    sleep 1
  done
}

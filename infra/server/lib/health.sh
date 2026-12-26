# shellcheck shell=bash
# Asks the running game how it is. Needs lib/common.sh.

game_port() { sed -n 's/^PORT=//p' "$GAME_ENV"; }

healthy() {
  curl --fail --silent --output /dev/null --max-time 4 "http://127.0.0.1:$(game_port)/healthz"
}

# serves_page FILE checks the front page itself. curl reads the key from a pipe, as others can see a command line.
serves_page() {
  local key
  key=$(sed -n 's/^ORIGIN_KEY=//p' "$GAME_ENV")
  printf 'header = "X-Origin-Key: %s"\n' "${key%%,*}" |
    curl --fail --silent --max-time 10 --config - "http://127.0.0.1:$(game_port)/" | cmp --silent - "$1"
}

# wait_until_healthy allows for a slow start, then looks again to catch a server that starts and falls over.
wait_until_healthy() {
  local attempt
  for ((attempt = 0; attempt < 30; attempt++)); do
    if healthy; then
      sleep 3
      healthy && serves_page "$LIVE/page/index.html" && return 0
    fi
    sleep 1
  done
  return 1
}

# players prints "idle", "busy ROOMS CONNECTIONS" or "unknown", going by the game's latest one-minute activity line.
players() {
  local line when rooms connections
  if ! systemctl is-active --quiet "$GAME_UNIT"; then
    echo idle # nobody can be playing on a server that is down
    return
  fi
  line=$(tac "$GAME_LOG" 2>/dev/null | grep --max-count=1 '"msg":"activity"') || true
  if ! read -r when rooms connections < <(jq -er '"\(.time) \(.rooms) \(.connections)"' <<<"$line" 2>/dev/null) ||
    ! when=$(date -d "$when" +%s 2>/dev/null) || [ $(($(date +%s) - when)) -gt 90 ] ||
    ! [[ "$rooms $connections" =~ ^[0-9]+\ [0-9]+$ ]]; then
    echo unknown
  elif [ "$rooms" -eq 0 ] && [ "$connections" -eq 0 ]; then
    echo idle
  else
    echo "busy $rooms $connections"
  fi
}

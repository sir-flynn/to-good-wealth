# shellcheck shell=bash
# Asks the running programs how they are. Needs lib/common.sh.

front_port() { sed -n 's/^PORT=//p' "$GAME_ENV"; }

# slot_setting SLOT NAME reads what the slot's unit is started with.
slot_setting() { sed -n "s/^$2=//p" "/opt/tgw/config/slot-$1.env"; }

# healthy PORT. The front desk passes the question on to the current slot, so on its port this asks both.
healthy() {
  curl --fail --silent --output /dev/null --max-time 4 "http://127.0.0.1:$1/healthz"
}

# serves_page PORT FILE checks the front page itself. curl reads the key from a pipe, as others can see a command line.
serves_page() {
  local key
  key=$(sed -n 's/^ORIGIN_KEY=//p' "$GAME_ENV")
  printf 'header = "X-Origin-Key: %s"\n' "${key%%,*}" |
    curl --fail --silent --max-time 10 --config - "http://127.0.0.1:$1/" | cmp --silent - "$2"
}

# wait_until_serving PORT FILE [TRIES] allows for a slow start, then looks again to catch a server that starts and falls over.
wait_until_serving() {
  local attempt
  for ((attempt = 0; attempt < ${3:-30}; attempt++)); do
    if healthy "$1"; then
      sleep 3
      healthy "$1" && serves_page "$1" "$2" && return 0
    fi
    sleep 1
  done
  return 1
}

# activity SLOT prints how many rooms and connections are open there, or fails if the server does not say.
activity() {
  local answer
  answer=$(curl --fail --silent --max-time 4 "http://$(slot_setting "$1" CONTROL)/activity" |
    jq -er '"\(.rooms) \(.connections)"' 2>/dev/null) &&
    [[ $answer =~ ^[0-9]+\ [0-9]+$ ]] && echo "$answer"
}

# tell SLOT WHAT JSON
tell() {
  curl --fail --silent --output /dev/null --max-time 5 --header 'Content-Type: application/json' --data "$3" \
    "http://$(slot_setting "$1" CONTROL)/$2"
}

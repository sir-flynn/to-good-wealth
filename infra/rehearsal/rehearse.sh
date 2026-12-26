#!/usr/bin/env bash
# Rehearses the server's whole life in containers, with no AWS and no way out to the network: first boot, every kind of
# release, rollback, the watchdog and the nightly update. Needs Docker, Go, Node 22 or later and jq. Takes about 10 minutes.
set -Eeuo pipefail
here=$(cd "$(dirname "$0")" && pwd)
infra=$(dirname "$here")
work=${XDG_CACHE_HOME:-$HOME/.cache}/tgw-rehearsal
KEY=0123456789abcdef0123456789abcdef
. "$infra/lib/archive.sh"
. "$here/machine.sh"
. "$here/checks.sh"

player=''
finish() {
  local result=$?
  set +e # clear up whatever happens
  [ -z "$player" ] || kill -9 "$player" 2>/dev/null
  if [ "$result" -ne 0 ]; then
    for name in "${machines[@]}"; do
      printf '\n---- %s: its last log lines\n' "$name"
      docker exec "$name" sh -c 'tail -n 15 /var/log/tgw/*.log; journalctl --no-pager -n 25' 2>&1
    done
  fi
  stop_machines
  rm -rf "$work"
  exit "$result"
}

game=tgw-rehearsal-game
on() { docker exec "$game" "$@"; }
# Runs the release document's own commands, as SSM Agent would.
release() {
  on env SSM_Commit="$(commit_of "$1")" SSM_Mode="$2" SSM_Force="${3:-no}" bash /fake/release-document.sh >"$work/output" 2>&1
}
said() { grep -q -- "$1" "$work/output" || { cat "$work/output"; false; }; }
address() { docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$game"; }
get() { curl --silent --max-time 5 -H "X-Origin-Key: $KEY" "http://$(address):8080$1"; }
status() { curl --silent --output /dev/null --max-time 5 --write-out '%{http_code}' "http://$(address):8080$1"; }
serving() { [ "$(get /)" = "$(cat "$work/bundle-$1/page/index.html")" ]; }
pointer_is() { [ "$(on cat /fake/bucket/current)" = "$(commit_of "$1")" ]; }
game_pid() { on systemctl show tgw-game --property MainPID --value; }
game_active() { on systemctl is-active --quiet tgw-game; }
signalled() { docker exec "$1" grep -q -- "--exit-code $2" /fake/signals.log 2>/dev/null; }
latest_activity() { on sh -c "grep '\"msg\":\"activity\"' /var/log/tgw/game.log | tail -n 1"; }
busy() { [ "$(latest_activity | jq .rooms)" -gt 0 ]; }
quiet() { [ "$(latest_activity | jq '.rooms + .connections')" = 0 ]; }
seated() { grep -q seated "$work/player"; }
closed() { grep -q "closed $1" "$work/player"; }
still_playing() { kill -0 "$player" 2>/dev/null && ! grep -q closed "$work/player"; }
changed_pid() { [ "$(game_pid)" != "$1" ] && [ "$(status /healthz)" = 403 ]; }
log_has() { on grep -q -- "$1" /var/log/tgw/ops.log; }

start_player() {
  : >"$work/player"
  node "$here/player.mjs" "$(address):8080" "$KEY" >"$work/player" 2>&1 &
  player=$!
  within 10 seated
}

trap finish EXIT
docker network inspect "$NETWORK" >/dev/null 2>&1 && { echo 'Another rehearsal is running'; trap - EXIT; exit 1; }
rm -rf "$work"
mkdir -p "$work"/fake/{bucket/bundles,bucket/server,parameters/tgw}

step 'Building'
build_servers &
docker build --quiet --tag "$IMAGE" "$here" >/dev/null
wait $!
printf '#!/bin/sh\nexit 1\n' >"$work/broken-server"
make_bundle a 'first page' 1
make_bundle b 'second page' 1
make_bundle c 'third page' 2
make_bundle d 'never seen' 3 "$work/broken-server"
make_bundle e 'tampered page' 2
echo changed >>"$work/fake/bucket/bundles/$(commit_of e).tar.gz"
make_bundle f 'sly page' 2
ln -s /etc/tgw/game.env "$work/bundle-f/page/key.txt"
store_bundle f
archive=$work/server.tar.gz
hash=$(server_archive "$infra" "$archive")
mv "$archive" "$work/fake/bucket/server/$hash.tar.gz"
commit_of a >"$work/fake/bucket/current"
printf '%s\n' "$KEY" >"$work/fake/parameters/tgw/origin-key"
awk '/^      Value: \|$/ { on = 1; next } on && /^$/ { exit } on { print $1 }' "$infra/game.yaml" >"$work/fake/parameters/tgw/settings"
from_template "$hash"
docker network create --internal "$NETWORK" >/dev/null

step 'First boot, with one reboot on the way, beside two servers that cannot work'
start_machine "$game" reboot-needed ''
start_machine tgw-rehearsal-no-pointer bucket/current "$(commit_of 9)"
start_machine tgw-rehearsal-bad-hash "bucket/server/$hash.tar.gz" 'not what was uploaded'
rebooting() { [ "$(docker inspect -f '{{.State.Running}}' "$game")" = false ]; }
check 'it reboots to finish the update' within 60 rebooting
check 'it has not reported yet' not docker cp "$game:/fake/signals.log" "$work/early-signals" 2>/dev/null
docker start "$game" >/dev/null
check 'it carries on by itself and reports healthy' within 90 signalled "$game" 0
check 'it never reported a failure' not signalled "$game" 1
check 'a server with no bundle to install reports failure' within 60 signalled tgw-rehearsal-no-pointer 1
check 'a server whose scripts were changed reports failure' within 60 signalled tgw-rehearsal-bad-hash 1
check 'and runs nothing from them' not docker exec tgw-rehearsal-bad-hash test -e /opt/tgw
docker rm --force --volumes tgw-rehearsal-no-pointer tgw-rehearsal-bad-hash >/dev/null
check 'the update asks for the newest system version' on grep -q -- '--releasever=latest upgrade' /fake/dnf.log
check 'the game serves the first page' serving a
check 'the pointer was left alone' pointer_is a
check 'without the key it answers 403' test "$(status /)" = 403
check 'the log agent runs with our settings' on systemctl is-active --quiet amazon-cloudwatch-agent
check 'the heartbeat reports the public site' within 70 log_has '"msg":"heartbeat","ok":true,"status":200'

step 'What the game process may do'
# Joins the running game's own control group, so this tests the real unit.
metadata() { on sh -c "$1 curl --silent --fail --max-time 3 -X PUT http://169.254.169.254/latest/api/token"; }
# shellcheck disable=SC2016 # for the shell in the container
join='echo $$ >/sys/fs/cgroup/system.slice/tgw-game.service/cgroup.procs;'
check 'root can reach the metadata address' test "$(metadata '')" = token
check 'the game cannot' not metadata "$join"
# shellcheck disable=SC2016 # likewise
check 'it runs as its own user' test "$(on sh -c 'ps -o user= -p "$(systemctl show tgw-game -P MainPID)"' | tr -d ' ')" = tgw-game
check 'other users cannot read the key' test "$(on stat -c %a /etc/tgw/game.env)" = 600
# shellcheck disable=SC2016 # likewise
as_game() { on sh -c 'exec nsenter --target "$(systemctl show tgw-game -P MainPID)" --mount setpriv --reuid tgw-game --regid tgw-game --clear-groups "$@"' sh "$@"; }
check 'it can read its own page' as_game test -r /srv/tgw/live/page/index.html
check 'it cannot open the lock on releases' not as_game sh -c ': </run/tgw/lock' 2>/dev/null
check 'nor could it outside its sandbox' not on setpriv --reuid tgw-game --regid tgw-game --clear-groups sh -c ': </run/tgw/lock' 2>/dev/null
check 'nor the one on system packages' not as_game sh -c ': </var/lib/rpm/.rpm.lock' 2>/dev/null

step 'Page-only release during a game'
start_player
before=$(game_pid)
check 'the release succeeds' release b page
check 'the new page is served' serving b
check 'so is the new sound' test "$(get /audio/tune.mp3)" = 'second page tune'
check 'an open page can still load its old files' test "$(get /assets/a.js)" = '// first page'
check 'the game was not restarted' test "$(game_pid)" = "$before"
check 'the player is still connected' still_playing
check 'the pointer moved' pointer_is b
check 'a page-only release of other server code is refused' not release c page
check 'and says why' said 'needs a full release'

step 'A page-only release that fails half way'
on touch /fake/refuse-pointer
check 'it is reported as failed' not release a page
on rm /fake/refuse-pointer
check 'the page is back' serving b
check 'the sound is back' test "$(get /audio/tune.mp3)" = 'second page tune'
check 'the player never noticed' still_playing
check 'the pointer was left alone' pointer_is b

step 'Full release while people are playing'
check 'the room shows in the activity line' within 70 busy
check 'the release is refused' not release c full
check 'and says how many are playing' said 'Refused: 1 rooms and 1 connections'
check 'the player is still connected' still_playing
on systemctl start tgw-os-update.service
check 'the nightly update leaves them alone too' log_has '"nights_skipped":1'
check 'a forced release succeeds' release c full yes
check 'the player was told of a restart' within 5 closed 1012
check 'the new page is served' serving c
check 'the pointer moved' pointer_is c

step 'Releases that must fail'
before=$(game_pid)
check 'a tampered bundle is refused' not release e full
check 'and says why' said 'does not match its stored checksum'
check 'a bundle with a link inside is refused' not release f full
check 'and says why' said 'something other than plain files'
check 'neither touched the game' test "$(game_pid)" = "$before"
check 'a bundle whose server will not run fails' not release d full
check 'and the previous release is back' said 'previous release is back and healthy'
check 'serving its page' serving c
check 'the pointer was left alone' pointer_is c
check 'nothing is left over' test "$(on sh -c 'ls /srv/tgw /srv/tgw/releases | grep -c -e incoming -e backup -e d-dd -e dddd')" = 0
check 'a commit that is not a commit is refused' not on env SSM_Commit='x; touch /tmp/oops' SSM_Mode=full SSM_Force=no bash /fake/release-document.sh 2>/dev/null
check 'an agent that passes no values runs nothing' not on bash /fake/release-document.sh 2>/dev/null

step 'A full release once everybody has left'
start_player
check 'the room shows in the activity line' within 70 busy
kill "$player"
check 'the player leaves' within 5 closed 4004
check 'the server knows it is empty' within 70 quiet
check 'an ordinary full release is allowed' release a full
check 'the page is served' serving a

step 'While deploy.sh runs'
on /opt/tgw/bin/hold start >/dev/null
check 'a release is refused' not release b page
check 'and says why' said 'blocked while deploy.sh runs'
on /opt/tgw/bin/hold stop-game >/dev/null
sleep 45 # more than two watchdog rounds
check 'the watchdog leaves a stopped game alone' not game_active
on /opt/tgw/bin/hold end >/dev/null
check 'the game comes back after the hold' within 10 game_active
on /opt/tgw/bin/hold stop-game >/dev/null
on sh -c 'echo "1 stopped" >/var/lib/tgw/hold'
check 'and if deploy.sh dies, once the hold lapses' within 90 game_active

step 'Failures'
check 'the game answers again' within 20 changed_pid 0
before=$(game_pid)
on kill -9 "$before"
check 'a crashed game is back in seconds' within 10 changed_pid "$before"
before=$(game_pid)
on kill -STOP "$before"
check 'a hung game is restarted' within 110 changed_pid "$before"
check 'by the watchdog' log_has 'failed three health checks'

step 'Old logs'
on sh -c 'cd /var/log/tgw && for n in 1 2 3 4; do echo old | gzip >game.log-2026010$n.gz; touch -d "$((n * 10)) days ago" game.log-2026010$n.gz; done
  printf "logrotate state -- version 2\n\"/var/log/tgw/game.log\" 2026-1-1-0:0:0\n" >/var/lib/logrotate/logrotate.status'
on systemctl start logrotate.service
check 'copies near 30 days old are gone, though the log is small' test "$(on sh -c 'find /var/log/tgw -mtime +21 | wc -l')" = 0
check 'the journal keeps to the same limit' on sh -c 'systemd-analyze cat-config systemd/journald.conf | grep -q ^MaxRetentionSec=3week'

step 'Nightly update when somebody starts a game half way through'
nights_skipped() { on cat /var/lib/tgw/skipped-updates 2>/dev/null; }
nights_are() { [ "$(nights_skipped)" = "$1" ]; }
updating() { [ "$(on systemctl show tgw-os-update.service --property ActiveState --value)" = activating ]; }
check 'the server knows it is empty' within 70 quiet
on rm /var/lib/tgw/skipped-updates # from the game above
on touch /fake/reboot-needed /fake/slow-upgrade
on systemctl start --no-block tgw-os-update.service
check 'the update begins' within 10 updating
start_player
check 'the room shows in the activity line' within 70 busy
check 'the update was still going' updating
on rm /fake/slow-upgrade
check 'the reboot is put off' within 20 nights_are 1
check 'and the player is still connected' still_playing
on systemctl start tgw-os-update.service
check 'the next night counts on from there' nights_are 2

step 'Nightly update when nobody is playing'
kill "$player"
check 'the server knows it is empty' within 70 quiet
on systemctl start --no-block tgw-os-update.service
check 'the reboot that was put off happens' within 60 rebooting
docker start "$game" >/dev/null
check 'the game starts again by itself' within 40 serving a
check 'first boot does not run twice' test "$(on grep -c -- '--exit-code 0' /fake/signals.log)" = 1
check 'and the count starts afresh' not nights_skipped

step 'Nightly update after 14 nights of players'
start_player
check 'the room shows in the activity line' within 70 busy
on sh -c 'echo 14 >/var/lib/tgw/skipped-updates; touch /fake/reboot-needed'
on systemctl start --no-block tgw-os-update.service
check 'it reboots all the same' within 60 rebooting

printf '\nThe rehearsal passed.\n'

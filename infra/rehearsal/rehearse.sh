#!/usr/bin/env bash
# Rehearses the server's whole life in containers, with no AWS and no way out to the network: first boot, every kind of
# release, two of them side by side, rollback, the watchdog and the nightly update. Needs Docker, Go, Node 22 or later and jq.
# Takes about 20 minutes.
set -Eeuo pipefail
here=$(cd "$(dirname "$0")" && pwd)
infra=$(dirname "$here")
work=${XDG_CACHE_HOME:-$HOME/.cache}/tgw-rehearsal
KEY=0123456789abcdef0123456789abcdef
. "$infra/lib/archive.sh"
. "$here/machine.sh"
. "$here/checks.sh"

players=()
finish() {
  local result=$?
  set +e # clear up whatever happens
  [ ${#players[@]} -eq 0 ] || kill -9 "${players[@]}" 2>/dev/null
  if [ "$result" -ne 0 ]; then
    cat "$work/output"
    tail -n 5 "$work"/player-*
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
# kept_inside PORT is true if the program there answers the machine itself and refuses everybody else. 7 is curl's word for refused.
kept_inside() {
  local result=0
  on curl --fail --silent --output /dev/null --max-time 5 "http://127.0.0.1:$1/healthz" || return
  curl --silent --output /dev/null --max-time 5 "http://$(address):$1/healthz" || result=$?
  [ "$result" = 7 ]
}
serving() { [ "$(get /)" = "$(cat "$work/bundle-$1/page/index.html")" ]; }
pointer_is() { [ "$(on cat /fake/bucket/current)" = "$(commit_of "$1")" ]; }
signalled() { docker exec "$1" grep -q -- "--exit-code $2" /fake/signals.log 2>/dev/null; }
log_has() { on grep -q -- "$1" /var/log/tgw/ops.log; }
releases_kept() { [ "$(on sh -c 'ls /srv/tgw/releases | wc -l')" = "$1" ]; }
nothing_left_over() { [ "$(on sh -c 'ls -A /srv/tgw /srv/tgw/front /etc/tgw | grep -c -e incoming -e backup -e next -e previous -e new')" = 0 ]; }
# cut_release_off LETTER [PLAYER] stops a full release into slot b just after the switch. A player opens a room there first.
cut_release_off() {
  release "$1" full &
  local releasing=$!
  # shellcheck disable=SC2016 # for the shell in the container
  on timeout 60 sh -c 'until [ "$(cat /srv/tgw/current)" = b ]; do sleep 0.1; done
    systemctl kill --signal=STOP tgw-release.service' || return
  [ -z "${2:-}" ] || start_player "$2" || return
  on systemctl kill --signal=TERM tgw-release.service
  on systemctl kill --signal=CONT tgw-release.service
  ! wait "$releasing"
}

# The two slots and the front desk. UNIT is game@a, game@b or front.
current_is() { [ "$(on cat /srv/tgw/current)" = "$1" ]; }
pid_of() { on systemctl show "tgw-$1" --property MainPID --value; }
active() { on systemctl is-active --quiet "tgw-$1"; }
closed_slot() { ! active "game@$1" && ! on test -e "/srv/tgw/$1" && ! on test -e "/var/lib/tgw/retired-$1"; }
answers() { [ "$(get /healthz)" = ok ]; }
restarted() { [ "$(pid_of "$1")" != "$2" ] && [ "$(pid_of "$1")" != 0 ] && answers; }
# retired_in SLOT SECONDS moves the time by which the retired release must close.
retired_in() {
  # shellcheck disable=SC2016 # for the shell in the container
  on flock /run/tgw/lock sh -c 'read -r _ rest <"$1" && echo "$(($(date +%s) + $2)) $rest" >"$1"' sh "/var/lib/tgw/retired-$1" "$2"
}

# Players have names, and their screens are the files player-NAME.
start_player() {
  : >"$work/player-$1"
  node "$here/player.mjs" "$(address):8080" "$KEY" "${2:-}" >"$work/player-$1" 2>&1 &
  players+=($!)
  echo $! >"$work/pid-$1"
  within 10 seated "$1"
}
seated() { grep -q '^seated' <<<"$(tail -n 1 "$work/player-$1")"; }
heard() { grep -q "^$2" "$work/player-$1"; }
undisturbed() { kill -0 "$(cat "$work/pid-$1")" 2>/dev/null && ! heard "$1" closed; }
room_of() { sed -n 's/^seated //p' "$work/player-$1" | tail -n 1; }
in_slot() { if [ "$2" = a ]; then [[ $(room_of "$1") =~ ^[A-R] ]]; else [[ $(room_of "$1") =~ ^[S-Z2-9] ]]; fi; }
leave() { kill "$(cat "$work/pid-$1")"; }

trap finish EXIT
docker network inspect "$NETWORK" >/dev/null 2>&1 && { echo 'Another rehearsal is running'; trap - EXIT; exit 1; }
rm -rf "$work"
mkdir -p "$work"/fake/{bucket/bundles,bucket/server,parameters/tgw}
: >"$work/output"

step 'Building'
build_servers &
docker build --quiet --tag "$IMAGE" "$here" >/dev/null
wait $!
printf '#!/bin/sh\nexit 1\n' >"$work/broken"
cp "$work/front" "$work/other-front"
echo 'the same program, but not the same file' >>"$work/other-front"
make_bundle a 'first page' 1
make_bundle b 'second page' 1
make_bundle c 'third page' 2
make_bundle d 'never seen' 3 "$work/broken"
make_bundle e 'tampered page' 2
echo changed >>"$work/fake/bucket/bundles/$(commit_of e).tar.gz"
make_bundle f 'sly page' 2
ln -s /etc/tgw/game.env "$work/bundle-f/page/key.txt"
store_bundle f
make_bundle 1 'page with a new front desk' 4 "$work/server" "$work/other-front"
make_bundle 2 'page with a broken front desk' 5 "$work/server" "$work/broken"
make_bundle 3 'page from before the front desk' 2
rm "$work/bundle-3/front"
store_bundle 3
make_bundle 4 'third page, corrected' 2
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
check 'the front desk can be reached from outside' not kept_inside 8080
check 'the game server behind it cannot' kept_inside 8081
check 'the log agent runs with our settings' on systemctl is-active --quiet amazon-cloudwatch-agent
check 'the heartbeat reports the public site' within 70 log_has '"msg":"heartbeat","ok":true,"status":200'

step 'What the programs that face the public may do'
# metadata UNIT joins the running unit's own control group first, so this tests the real one. '' stays outside. Failing to join
# counts as an answer, so that it cannot pass for a refusal.
metadata() {
  # shellcheck disable=SC2016 # for the shell in the container
  on sh -c '[ -z "$1" ] || echo $$ >"/sys/fs/cgroup$(systemctl show "tgw-$1" -P ControlGroup)/cgroup.procs" || exit 0
    curl --silent --fail --max-time 3 -X PUT http://169.254.169.254/latest/api/token' sh "$1"
}
check 'root can reach the metadata address' test "$(metadata '')" = token
# as UNIT COMMAND... runs it as that unit's process sees the machine.
as() { on nsenter --target "$(pid_of "$1")" --mount setpriv --reuid tgw-game --regid tgw-game --clear-groups "${@:2}"; }
for unit in game@a front; do
  check "$unit cannot" not metadata "$unit"
  check 'it runs as its own user' test "$(on ps -o user= -p "$(pid_of "$unit")" | tr -d ' ')" = tgw-game
  check 'it can read the page' as "$unit" test -r /srv/tgw/a/page/index.html
  check 'it cannot open the lock on releases' not as "$unit" sh -c ': </run/tgw/lock' 2>/dev/null
  check 'nor the one on system packages' not as "$unit" sh -c ': </var/lib/rpm/.rpm.lock' 2>/dev/null
done
check 'nor could it outside its sandbox' not on setpriv --reuid tgw-game --regid tgw-game --clear-groups sh -c ': </run/tgw/lock' 2>/dev/null
check 'other users cannot read the key' test "$(on stat -c %a /etc/tgw/game.env)" = 600

step 'Page-only release during a game'
start_player one
check 'the game is in slot a' in_slot one a
before=$(pid_of game@a)
check 'the release succeeds' release b page
check 'the new page is served' serving b
check 'so is the new sound' test "$(get /audio/tune.mp3)" = 'second page tune'
check 'an open page can still load its old files' test "$(get /assets/a.js)" = '// first page'
check 'the game was not restarted' test "$(pid_of game@a)" = "$before"
check 'the pointer moved' pointer_is b
check 'a page-only release of other server code is refused' not release c page
check 'and says why' said 'needs a full release'

step 'A page-only release that fails half way'
on touch /fake/refuse-pointer
check 'it is reported as failed' not release a page
on rm /fake/refuse-pointer
check 'the page is back' serving b
check 'the sound is back' test "$(get /audio/tune.mp3)" = 'second page tune'
check 'the pointer was left alone' pointer_is b

step 'Full releases that must fail, during a game'
check 'a tampered bundle is refused' not release e full
check 'and says why' said 'does not match its stored checksum'
check 'a bundle with a link inside is refused' not release f full
check 'and says why' said 'something other than plain files'
check 'a bundle from before the front desk is refused' not release 3 full
check 'and says why' said 'has no front desk'
check 'a bundle whose server will not run fails' not release d full
check 'and says that nothing is lost' said 'previous release is serving and healthy'
check 'its slot is free again' closed_slot b
check 'one that is cut off after the switch is undone' cut_release_off c
check 'and says so' said 'previous release is serving and healthy'
check 'the slot is switched back' current_is a
check 'the other is free again' closed_slot b
check 'the page is the same' serving b
check 'the pointer was left alone' pointer_is b
check 'nothing is left over' nothing_left_over
check 'and only one release is kept' releases_kept 1
check 'if somebody has started a game on it by then' cut_release_off c early
check 'it is undone too' said 'previous release is serving and healthy'
check 'the slot is switched back' current_is a
check 'the page is the same' serving b
check 'but that game goes on' in_slot early b
check 'and its player noticed nothing' undisturbed early
leave early
check 'until they leave' within 5 heard early 'closed 4004'
check 'then its slot is free again' within 70 closed_slot b
check 'and only one release is kept' releases_kept 1
check 'the game was not restarted' test "$(pid_of game@a)" = "$before"
check 'and through all of it the player noticed nothing' undisturbed one
check 'a commit that is not a commit is refused' not on env SSM_Commit='x; touch /tmp/oops' SSM_Mode=full SSM_Force=no bash /fake/release-document.sh 2>/dev/null
check 'an agent that passes no values runs nothing' not on bash /fake/release-document.sh 2>/dev/null

step 'Full release during a game'
front=$(pid_of front)
on touch /fake/refuse-pointer
check 'the release succeeds, though it cannot be recorded yet' release c full
check 'and says so' said 'the bucket could not be told yet'
check 'the new page is served' serving c
check 'the pointer has not moved' pointer_is b
on rm /fake/refuse-pointer
check 'it moves once it can' within 70 pointer_is c
check 'the older game goes on' test "$(pid_of game@a)" = "$before"
check 'the front desk is the same, so it was not restarted' test "$(pid_of front)" = "$front"
check 'the player noticed nothing' undisturbed one
check 'the older server knows where to send its tables' on grep -q 'newer release has taken over' /var/log/tgw/game-a.log
start_player two
check 'a new room opens on the new release' in_slot two b
check 'nor can the second game server be reached from outside' kept_inside 8082
start_player friend "$(room_of one)"
check 'a friend can still join the older one' test "$(room_of friend)" = "$(room_of one)"
check 'and gets its page' test "$(get "/play/$(room_of one)")" = "$(cat "$work/bundle-b/page/index.html")"
check 'and its files' test "$(get /assets/b.js)" = '// second page'

step 'While two releases run'
check 'a page-only release goes to the new one' release 4 page
check 'the new page is served' serving 4
check 'the older room keeps its own' test "$(get "/play/$(room_of one)")" = "$(cat "$work/bundle-b/page/index.html")"
check 'a third release is refused' not release a full
check 'and says how many rooms are in its way' said 'Refused: the older release still has 1 rooms open, until'
docker exec --detach "$game" flock /run/tgw/lock sleep 5 # as the watchdog or bin/close-retired would, for less
sleep 1
on systemctl start tgw-os-update.service
check 'the nightly update waits its turn' not log_has 'Put off until tomorrow night: a release is under way'
check 'and sees the games on both' log_has 'players: busy 2 3"'
before=$(pid_of game@b)
sleep 65 # more than one look at whether it can close
check 'the older release stays while it has a game' active game@a
check 'and nobody has noticed anything' undisturbed one
check 'on either' undisturbed two

step 'The older release runs out of time'
retired_in a 500
check 'its players are warned' within 70 heard one 'error closing'
check 'those on the new release are not' not heard two error
check 'they can still play' undisturbed one
retired_in a 0
check 'it closes' within 90 closed_slot a
check 'its players hear that the room is gone' within 15 heard one 'error no_room'
check 'the new release goes on' test "$(pid_of game@b)" = "$before"
check 'its player noticed nothing' undisturbed two
check 'the old files are gone' releases_kept 1

step 'The older release closes by itself once it is empty'
check 'a full release goes to the free slot' release a full
check 'which is a' current_is a
check 'the player on the older one plays on' undisturbed two
leave two
check 'they leave' within 5 heard two 'closed 4004'
check 'the older release closes' within 70 closed_slot b
check 'the page is served' serving a

step 'A forced release ends the oldest games only'
start_player three
check 'the release succeeds' release c full
start_player four
check 'a third is refused' not release b full
check 'unless forced' release b full yes
check 'and says what that costs' said 'has 1 rooms open'
check 'the oldest player was told' heard three 'closed 1012'
check 'and that the room is gone' within 15 heard three 'error no_room'
check 'the other plays on' undisturbed four
check 'the new page is served' serving b

step 'A new front desk'
front=$(pid_of front)
leave four
check 'the older release closes' within 70 closed_slot b
start_player five
check 'one that will not run is undone' not release 2 full
check 'and says so' said 'previous release is serving and healthy'
check 'the page is served' serving b
check 'the player is back in their seat' within 15 seated five
check 'the old program is back' on sh -c 'cmp /srv/tgw/front/front /srv/tgw/a/front'
start_player six
front=$(pid_of front)
check 'one that works is installed' release 1 full
check 'it is the new program' on cmp /srv/tgw/front/front /srv/tgw/b/front
check 'and running' restarted front "$front"
check 'the new page is served' serving 1
check 'the player is back in the same seat' within 15 seated six
check 'on the older release' in_slot six a

step 'A reboot while two releases run'
on systemctl reboot || true
check 'the machine goes down' within 60 rebooting
docker start "$game" >/dev/null
check 'the current release starts by itself' within 40 serving 1
check 'the older one does not' not active game@a
check 'and is cleared away' within 70 closed_slot a

step 'While deploy.sh runs'
on /opt/tgw/bin/hold start >/dev/null
check 'a release is refused' not release b page
check 'and says why' said 'blocked while deploy.sh runs'
on /opt/tgw/bin/hold stop-game >/dev/null
sleep 45 # more than two watchdog rounds
check 'the watchdog leaves a stopped game alone' not active game@b
# As after a power cut in the middle of a release, and with the choice of deploy.sh --bundle in the bucket.
# shellcheck disable=SC2016 # for the shell in the container
on sh -c 'rm /var/lib/tgw/pointer; printf %s "$1" >/fake/bucket/current' sh "$(commit_of 9)"
on systemctl start tgw-close-retired.service
check 'a pointer that deploy.sh has moved is left alone' pointer_is 9
on /opt/tgw/bin/hold end >/dev/null
check 'the game comes back after the hold' within 10 active game@b
check 'and the pointer names it again' within 70 pointer_is 1
on /opt/tgw/bin/hold stop-game >/dev/null
on sh -c 'echo "1 stopped" >/var/lib/tgw/hold'
check 'and if deploy.sh dies, once the hold lapses' within 90 active game@b

step 'Failures'
check 'the game answers again' within 20 answers
before=$(pid_of game@b)
on kill -9 "$before"
check 'a crashed game is back in seconds' within 10 restarted game@b "$before"
start_player seven
check 'a second release starts' release c full
for unit in game@a front; do
  before=$(pid_of "$unit")
  on kill -STOP "$before"
  check "$unit is restarted when it hangs" within 110 restarted "$unit" "$before"
done
check 'by the watchdog' log_has 'The front desk failed three health checks'
check 'the older game was left alone' heard seven seated
check 'and its player is back' within 15 seated seven
on kill -STOP "$(pid_of game@b)"
check 'an older release that hangs is closed, as its games are lost' within 180 closed_slot b
check 'the current one goes on' serving c

step 'Old logs'
on sh -c 'cd /var/log/tgw && for n in 1 2 3 4; do echo old | gzip >game-a.log-2026010$n.gz; touch -d "$((n * 10)) days ago" game-a.log-2026010$n.gz; done
  printf "logrotate state -- version 2\n\"/var/log/tgw/game-a.log\" 2026-1-1-0:0:0\n" >/var/lib/logrotate/logrotate.status'
on systemctl start logrotate.service
check 'copies near 30 days old are gone, though the log is small' test "$(on sh -c 'find /var/log/tgw -mtime +21 | wc -l')" = 0
check 'the journal keeps to the same limit' on sh -c 'systemd-analyze cat-config systemd/journald.conf | grep -q ^MaxRetentionSec=3week'

step 'Nightly update when somebody starts a game half way through'
quiet() { [ "$(on curl --silent http://127.0.0.1:9081/activity | jq '.rooms + .connections')" = 0 ]; }
nights_skipped() { on cat /var/lib/tgw/skipped-updates 2>/dev/null; }
nights_are() { [ "$(nights_skipped)" = "$1" ]; }
updating() { [ "$(on systemctl show tgw-os-update.service --property ActiveState --value)" = activating ]; }
check 'nobody is playing' within 15 quiet
on rm /var/lib/tgw/skipped-updates # from the games above
on touch /fake/reboot-needed /fake/slow-upgrade
on systemctl start --no-block tgw-os-update.service
check 'the update begins' within 10 updating
start_player eight
check 'the update was still going' updating
on rm /fake/slow-upgrade
check 'the reboot is put off' within 20 nights_are 1
check 'and the player is still connected' undisturbed eight
on systemctl start tgw-os-update.service
check 'the next night counts on from there' nights_are 2

step 'Nightly update when nobody is playing'
leave eight
check 'nobody is playing' within 15 quiet
on systemctl start --no-block tgw-os-update.service
check 'the reboot that was put off happens' within 60 rebooting
docker start "$game" >/dev/null
check 'the game starts again by itself' within 40 serving c
check 'first boot does not run twice' test "$(on grep -c -- '--exit-code 0' /fake/signals.log)" = 1
check 'and the count starts afresh' not nights_skipped

step 'Nightly update after 14 nights of players'
start_player nine
on sh -c 'echo 14 >/var/lib/tgw/skipped-updates; touch /fake/reboot-needed'
on systemctl start --no-block tgw-os-update.service
check 'it reboots all the same' within 60 rebooting

printf '\nThe rehearsal passed.\n'

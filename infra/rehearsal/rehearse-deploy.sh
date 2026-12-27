#!/usr/bin/env bash
# Rehearses the owner's deploy.sh against a pretend AWS. Needs only bash, jq and openssl. Takes a few seconds, or some
# minutes on Windows.
set -Eeuo pipefail
here=$(cd "$(dirname "$0")" && pwd)
infra=$(dirname "$here")
FAKE=$(mktemp -d)
export FAKE POLL_SECONDS=0
export AWS_ACCESS_KEY_ID=stray AWS_PROFILE=default # deploy.sh must ignore both
. "$here/checks.sh"
. "$infra/settings.env"
trap 'rm -rf "$FAKE"' EXIT

mkdir -p "$FAKE"/{bin,stacks,bucket/bundles,parameters/tgw,parameters/aws/service/ami-amazon-linux-latest}
cp "$here/fakes/aws-owner" "$FAKE/bin/aws"
case $OSTYPE in
  msys | cygwin) # see lib/windows.sh: the stand-in needs the same help
    printf '#!/bin/bash\nexec "%s" --binary "$@"\n' "$(command -v jq)" >"$FAKE/bin/jq"
    PATH=$FAKE/bin:$PATH
    FAKE=$(cygpath --mixed "$FAKE")
    ;;
  *) PATH=$FAKE/bin:$PATH ;;
esac
echo "$ACCOUNT_ID $OWNER_ARN" >"$FAKE/identity"
: >"$FAKE/server"
echo ami-0123456789abcdef0 >"$FAKE/parameters/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
commit=$(printf '%040d' 7)
newer=$(printf '%040d' 8)
older=$(printf '%040d' 6) # from before releases ran side by side

# deploy ANSWER ARGUMENTS... runs deploy.sh, giving ANSWER to whatever it asks.
deploy() {
  local answer=$1
  shift
  "$infra/deploy.sh" "$@" <<<"$answer" >"$FAKE/output" 2>&1
}
said() { grep -q -- "$1" "$FAKE/output" || { cat "$FAKE/output"; false; }; }
asked() { [ "$(jq -r --arg k "$2" '.[] | select(.ParameterKey == $k) | .ParameterValue // "kept"' "$FAKE/asked-$1.json")" = "$3" ]; }
sent() { grep -q -- "$1" "$FAKE/on-server"; }
last_sent() { grep -q -- "$1" <<<"$(tail -n 1 "$FAKE/on-server")"; }
stored_key() { cat "$FAKE/parameters/tgw/origin-key"; }
pointer_is() { [ "$(cat "$FAKE/bucket/current")" = "$1" ]; }
settled() { [ ! -e "$FAKE/bucket/unsettled-pointer" ]; }
# store_bundle COMMIT FILES... stores a small bundle that holds those.
store_bundle() {
  local file
  mkdir -p "$FAKE/bundle-$1"
  for file in "${@:2}"; do echo "$file" >"$FAKE/bundle-$1/$file"; done
  tar --create --gzip --directory "$FAKE/bundle-$1" "${@:2}" >"$FAKE/bucket/bundles/$1.tar.gz"
}
carried_out() { [ "$(wc -l <"$FAKE/executed")" -eq "$1" ]; }
# next_change ACTION REPLACEMENT PROPERTY describes what the next change set does to the server.
next_change() {
  jq -n --arg a "$1" --arg r "$2" --arg p "$3" '{Status: "CREATE_COMPLETE", Changes: [{ResourceChange: {Action: $a,
    LogicalResourceId: "Server", ResourceType: "AWS::EC2::Instance", Replacement: $r, Scope: ["Properties"],
    Details: [{Target: {Attribute: "Properties", Name: $p}}]}}]}' >"$FAKE/next-change.json"
}

step 'Whose account'
echo "999999999999 arn:aws:iam::999999999999:user/flynn.robinson" >"$FAKE/identity"
check 'another account is refused' not deploy '' key
check 'and says why' said 'is for account 999999999999'
echo "$ACCOUNT_ID arn:aws:iam::$ACCOUNT_ID:root" >"$FAKE/identity"
check 'another sign-in is refused' not deploy '' key
check 'nothing else was asked of either' not grep -qv get-caller-identity "$FAKE/calls"
echo "$ACCOUNT_ID $OWNER_ARN" >"$FAKE/identity"

step 'First time'
next_change Add '' ''
check 'the foundation deploys' deploy '' foundation
check 'for the right repository' asked tgw-foundation GitHubSubject "$GITHUB_SUBJECT"
check 'labelled with the project' grep -q -- '--tags Key=Project,Value=to-good-wealth' "$FAKE/calls"
check 'the server needs a key first' not deploy '' game
check 'the key is made' deploy '' key
key=$(stored_key)
check 'and is long' test ${#key} = 64
check 'a second time changes nothing' deploy '' key
check 'it is still the same' test "$(stored_key)" = "$key"
check 'a bundle that is not stored is refused' not deploy '' first-bundle "$commit"
store_bundle "$older" server commit
check 'so is one that is too old' not deploy '' first-bundle "$older"
check 'and says why' said 'has no front desk'
store_bundle "$commit" server front commit
check 'a stored one is chosen' deploy '' first-bundle "$commit"
check 'the pointer names it' test "$(cat "$FAKE/bucket/current")" = "$commit"
echo ROLLBACK_COMPLETE >"$FAKE/stacks/tgw-game"
check 'after a failed first try another bundle can be chosen' deploy '' first-bundle "$commit"
check 'and it says to delete the failed stack' said 'delete the tgw-game stack'
check 'the server is refused until then' not deploy owner@example.com game
check 'and says why' said 'never finished being created'
echo REVIEW_IN_PROGRESS >"$FAKE/stacks/tgw-game"
check 'so it can when the stack was only prepared' deploy '' first-bundle "$commit"
check 'something that is not an alert address is refused' not deploy nobody game
check 'the server deploys' deploy owner@example.com game
check 'with the address given' asked tgw-game AlertEmail owner@example.com
check 'in the first zone' asked tgw-game ActiveSubnet A
hash=$(jq -r '.[] | select(.ParameterKey == "ServerFilesHash").ParameterValue' "$FAKE/asked-tgw-game.json")
check 'its scripts are stored under their own hash' test "$(sha256sum "$FAKE/bucket/server/$hash.tar.gz" | cut -d ' ' -f 1)" = "$hash"
check 'the site deploys without asking for the address again' deploy '' edge
check 'with the key' asked tgw-edge OriginKey "$key"
check 'choosing a first bundle is now refused' not deploy '' first-bundle "$commit"

step 'Everyday changes'
next_change Modify False SecurityGroupIds
before=$(wc -l <"$FAKE/executed")
check 'a restart is not done without a yes' not deploy no game
check 'and is announced' said 'may be RESTARTED'
check 'nothing was carried out' carried_out "$before"
check 'the change set is dropped' test -s "$FAKE/dropped"
check 'releases were blocked meanwhile' sent 'hold start'
check 'and are allowed again' last_sent 'hold end'
check 'a yes carries it out' deploy yes game
check 'the image stays pinned' asked tgw-game ImageId kept
check 'alarms can move to another address' deploy yes game --alert-email "alarms@$DOMAIN"
check 'which the server gets' asked tgw-game AlertEmail "alarms@$DOMAIN"
check 'the site then deploys' deploy yes edge
check 'with the same address' asked tgw-edge AlertEmail "alarms@$DOMAIN"
next_change Modify Conditional UserData
check 'an edited boot script alone is refused' not deploy yes game
check 'and says why' said 'boot script has changed'
jq 'map(if .ParameterKey == "ServerFilesHash" then .ParameterValue = "0" else . end)' "$FAKE/live-tgw-game.json" >"$FAKE/live"
mv "$FAKE/live" "$FAKE/live-tgw-game.json"
check 'so are changed server scripts' not deploy yes game
check 'and says what to do' said 'Add --replace-server'

step 'Replacing the server'
next_change Modify True SubnetId
echo UPDATE_ROLLBACK_COMPLETE >"$FAKE/fail"
check 'a replacement that fails is reported' not deploy yes game --replace-server
check 'with the reason' said 'Failed to receive 1 resource signal'
check 'the game was stopped politely first' sent 'hold stop-game'
check 'and started again after' last_sent 'hold end'
rm "$FAKE/fail"
check 'one that works moves to the other zone' deploy yes game --replace-server
check 'which is B' asked tgw-game ActiveSubnet B
check 'and the next goes back' deploy yes game --replace-server
check 'to A' asked tgw-game ActiveSubnet A

step 'Replacing the server with one that needs a newer bundle'
echo "$older" >"$FAKE/bucket/current" # as the live server left it before the front desk came
before=$(wc -l <"$FAKE/executed")
: >"$FAKE/on-server"
check 'without naming one it is refused' not deploy yes game --replace-server
check 'and says why' said "bundle for $older is too old"
check 'and what to do' said 'add --bundle COMMIT'
check 'a new image is refused too' not deploy yes game --new-image
check 'nothing was carried out' carried_out "$before"
check 'and the game was not stopped' not sent 'stop-game'
check 'a bundle that is not stored is refused' not deploy yes game --replace-server --bundle "$newer"
store_bundle "$newer" server front commit
check 'so is one for the server that is there' not deploy yes game --bundle "$newer"
check 'and it says why' said 'only a new server installs a bundle'
check 'a no leaves everything' not deploy no game --replace-server --bundle "$newer"
check 'the pointer too' pointer_is "$older"
echo UPDATE_ROLLBACK_COMPLETE >"$FAKE/fail"
check 'if the new server fails' not deploy yes game --replace-server --bundle "$newer"
check 'the pointer goes back' pointer_is "$older"
check 'and says so' said 'would install 0*6 again'
check 'nothing is left to settle' settled
rm "$FAKE/fail"
touch "$FAKE/refuse-execute"
check 'if the change never starts' not deploy yes game --replace-server --bundle "$newer"
rm "$FAKE/refuse-execute"
check 'the pointer goes back too' pointer_is "$older"
echo UPDATE_IN_PROGRESS >"$FAKE/fail"
check 'if this script is cut off during the change' not deploy yes game --replace-server --bundle "$newer"
check 'the new server can still read what to install' pointer_is "$newer"
check 'and it says what to do' said 'has settled, run: deploy.sh resume'
echo UPDATE_ROLLBACK_COMPLETE >"$FAKE/stacks/tgw-game"
check 'until then there is no second try' not deploy yes game --replace-server --bundle "$newer"
check 'and it says why' said 'First run: deploy.sh resume'
check 'which works' deploy '' resume
check 'and puts the pointer back' pointer_is "$older"
check 'and lifts the block' last_sent 'hold end'
check 'nothing is left to settle' settled
check 'cut off again' not deploy yes game --replace-server --bundle "$newer"
echo UPDATE_ROLLBACK_COMPLETE >"$FAKE/stacks/tgw-game"
echo "$commit" >"$FAKE/bucket/current"
check 'and then a release, before resuming' deploy '' resume
check 'the pointer stays with that release' pointer_is "$commit"
echo UPDATE_COMPLETE >"$FAKE/fail"
check 'if it is cut off just after the new server came up' not deploy yes game --replace-server --bundle "$newer"
check 'the pointer stays' pointer_is "$newer"
check 'and nothing is left to settle' settled
rm "$FAKE/fail"
echo "$commit" >"$FAKE/bucket/current"
check 'if all goes well' deploy yes game --replace-server --bundle "$newer"
check 'the pointer stays too' pointer_is "$newer"
check 'and nothing is left to settle' settled

step 'Changing the key'
next_change Modify False DistributionConfig
check 'the new key joins the old' deploy '' rotate-key begin
check 'after it' test "$(stored_key | cut -d , -f 1)" = "$key"
new=$(stored_key | cut -d , -f 2)
check 'a second start is refused' not deploy '' rotate-key begin
check 'CloudFront gets the new one' deploy "$(printf 'yes\nyes')" edge
check 'and only that' asked tgw-edge OriginKey "$new"
check 'the old one goes' deploy yes rotate-key finish
check 'and it says to release once more' said 'Now do a full release'
check 'leaving the new' test "$(stored_key)" = "$new"
check 'no key was ever on a command line' not grep -q -e "$key" -e "$new" "$FAKE/calls"

step 'Protection'
check 'all three stacks' deploy '' protect
check 'are protected' test "$(sort "$FAKE/protected" | tr '\n' ' ')" = 'tgw-edge tgw-foundation tgw-game '

printf '\nThe rehearsal passed.\n'

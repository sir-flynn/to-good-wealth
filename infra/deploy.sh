#!/usr/bin/env bash
# Deploys the stacks. Only the owner runs this. It uses the AWS profile named in settings.env, and nothing else.
set -Eeuo pipefail
infra=$(cd "$(dirname "$0")" && pwd)

usage() {
  cat <<'TEXT'
Usage: infra/deploy.sh COMMAND

In order, the first time:
  foundation             the releases bucket and GitHub's permission to release
  key                    create the origin key, if there is none
  first-bundle COMMIT    choose the bundle that a new server installs, after an upload-only release
  game                   the server
  edge                   the public site
  protect                turn on termination protection for all three stacks

Later:
  game --replace-server  move to a new server in the other zone: a broken server, a lost zone, or changed server scripts
  game --new-image       move to a new server from the newest Amazon Linux image
  game --replace-server --bundle COMMIT
                         the same, with a stored bundle that the present server is too old to run
  game --instance-type T change the server's size, which restarts it
  game --alert-email A   send alarms to another address. Then run edge too
  rotate-key begin|finish
  resume                 lift the block on releases after an interrupted run
TEXT
  exit 2
}

[ $# -gt 0 ] || usage
for tool in aws jq openssl; do command -v "$tool" >/dev/null || { echo "Stopped: $tool is not installed" >&2; exit 1; }; done

umask 077
private=$(mktemp -d)
. "$infra/lib/windows.sh"
. "$infra/settings.env"
BUCKET=tgw-releases-$ACCOUNT_ID-$REGION
. "$infra/lib/aws.sh"
. "$infra/lib/archive.sh"
. "$infra/lib/stack.sh"
. "$infra/lib/parameters.sh"
. "$infra/lib/server.sh"
. "$infra/lib/key.sh"

finish() {
  local result=$?
  set +e
  drop_change_set
  put_pointer_back
  allow_releases
  rm -rf "$private"
  exit "$result"
}
trap finish EXIT
trap 'exit 130' INT TERM

deploy_foundation() {
  start_parameters
  give OwnerArn "$OWNER_ARN"
  give GitHubSubject "$GITHUB_SUBJECT"
  block_releases
  prepare_stack "$REGION" tgw-foundation "$infra/foundation.yaml"
  if [ -n "$change_set" ]; then carry_out; fi
}

# check_bundle COMMIT
check_bundle() {
  [[ $1 =~ ^[0-9a-f]{40}$ ]] || die 'give the full 40-character commit'
  object_exists "bundles/$1.tar.gz" || die 'that bundle is not stored. Run the Release workflow in upload-only mode first'
}

# point_to COMMIT chooses what a new server installs.
point_to() {
  printf '%s' "$1" >"$private/current"
  home s3api put-object --bucket "$BUCKET" --key current --body "$private/current" --content-type text/plain >/dev/null
}

set_first_bundle() {
  local commit=$1 status
  status=$(stack_status "$REGION" tgw-game)
  never_created "$status" || die 'the server is already there. Use the Release button in GitHub instead'
  check_bundle "$commit"
  point_to "$commit"
  say "A new server will install $commit."
  if [[ $status == ROLLBACK_* ]]; then say 'Before deploy.sh game, delete the tgw-game stack that failed.'; fi
}

pointed_before='' # the bundle to go back to if the new server does not work

# put_pointer_back leaves the pointer alone while the stack is still changing, as a new server may be about to read it.
put_pointer_back() {
  local commit=$pointed_before
  [ -n "$commit" ] || return 0
  pointed_before=''
  case $(stack_status "$REGION" tgw-game) in
    *_IN_PROGRESS) say "A new server is still set to install the new bundle. The present one runs $commit." ;;
    *) point_to "$commit" && say "A new server would install $commit again." ;;
  esac
}

newest_image() {
  home ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 \
    --query Parameter.Value --output text
}

deploy_game() {
  local replace=no image=keep size='' alert='' bundle='' new=no status subnet effect before
  while [ $# -gt 0 ]; do
    case $1 in
      --replace-server) replace=yes ;;
      --new-image) image=newest ;;
      --bundle) bundle=${2:?give the commit} && shift ;;
      --instance-type) size=${2:?give the size} && shift ;;
      --alert-email) alert=${2:?give the address} && shift ;;
      *) usage ;;
    esac
    shift
  done
  status=$(stack_status "$REGION" tgw-game)
  refuse_unready tgw-game "$status"
  if never_created "$status"; then new=yes; fi

  key_exists || die 'there is no origin key yet. Run: deploy.sh key'
  object_exists current || die 'no bundle is chosen yet. Run: deploy.sh first-bundle COMMIT'
  if [ -n "$bundle" ]; then
    [ "$new" = no ] || die 'there is no server yet. Use first-bundle instead'
    [ "$replace$image" != nokeep ] || die 'only a new server installs a bundle. Add --replace-server, or use the Release button in GitHub'
    check_bundle "$bundle"
  fi
  block_releases
  upload_server_files

  start_parameters
  give_zone
  give_alert_email "$alert"
  give ServerFilesHash "$server_hash"
  give CloudFrontPrefixListId "$(home ec2 describe-managed-prefix-lists \
    --filters Name=prefix-list-name,Values=com.amazonaws.global.cloudfront.origin-facing \
    --query 'PrefixLists[0].PrefixListId' --output text)"
  if [ "$new" = yes ]; then
    subnet=A
    give ImageId "$(newest_image)"
    if [ -n "$size" ]; then give InstanceType "$size"; fi
  else
    if [ "$replace$image" = nokeep ] && [ "$(live_parameter "$REGION" tgw-game ServerFilesHash)" != "$server_hash" ]; then
      die 'infra/server has changed, and those scripts are only read by a new server. Add --replace-server'
    fi
    subnet=$(live_parameter "$REGION" tgw-game ActiveSubnet)
    if [ "$replace" = yes ]; then subnet=$(tr AB BA <<<"$subnet"); fi
    if [ "$image" = newest ]; then give ImageId "$(newest_image)"; else keep ImageId; fi
    if [ -n "$size" ]; then give InstanceType "$size"; else keep InstanceType; fi
  fi
  give ActiveSubnet "$subnet"

  prepare_stack "$REGION" tgw-game "$infra/game.yaml"
  [ -n "$change_set" ] || return 0
  effect=$(server_effect)
  if [ "$effect" = restarted ] &&
    jq -e 'any(.Changes[].ResourceChange.Details[]?; .Target.Name == "UserData")' "$changes" >/dev/null; then
    die 'the boot script has changed, which would restart the server and do nothing else. Add --replace-server'
  fi
  case $effect in
    replaced) confirm 'The server will be REPLACED. All games end, and the site is down for several minutes.' && stop_game ;;
    restarted) confirm 'The server may be RESTARTED. All games end, and the site is down for a minute or two.' ;;
  esac
  if [ -n "$bundle" ]; then
    home s3api get-object --bucket "$BUCKET" --key current "$private/before" >/dev/null
    before=$(tr -d '[:space:]' <"$private/before")
    [[ $before =~ ^[0-9a-f]{40}$ ]] || die 'the pointer does not name a bundle'
    pointed_before=$before
    point_to "$bundle"
  fi
  carry_out
  pointed_before=''
  remove_old_documents
}

deploy_edge() {
  start_parameters
  give_zone
  give_alert_email
  read_key
  if two_keys; then
    confirm 'A key rotation is under way. Every running release must already know the new key: a full release since rotate-key begin, and then the older one closed, which takes up to 6 hours.'
  fi
  keep_newest_key
  give_secret OriginKey "$key_file"
  block_releases
  prepare_stack "$EDGE_REGION" tgw-edge "$infra/edge.yaml"
  [ -n "$change_set" ] || return 0
  if [ "$(stack_status "$EDGE_REGION" tgw-edge)" != REVIEW_IN_PROGRESS ]; then
    confirm 'Changing CloudFront may drop players for a moment. Best done when nobody is playing.'
  fi
  carry_out
}

protect() {
  home cloudformation update-termination-protection --enable-termination-protection --stack-name tgw-foundation >/dev/null
  home cloudformation update-termination-protection --enable-termination-protection --stack-name tgw-game >/dev/null
  aws_in "$EDGE_REGION" cloudformation update-termination-protection --enable-termination-protection --stack-name tgw-edge >/dev/null
  say 'All three stacks are protected from deletion.'
}

resume() {
  held=$(running_server) # finish lifts the block
  [ -n "$held" ] || die 'no game server is running'
}

command=$1
shift
check_account
case $command in
  foundation) deploy_foundation ;;
  key) create_key ;;
  first-bundle) set_first_bundle "${1:?give the commit}" ;;
  game) deploy_game "$@" ;;
  edge) deploy_edge ;;
  rotate-key) case ${1:-} in begin) begin_rotation ;; finish) finish_rotation ;; *) usage ;; esac ;;
  protect) protect ;;
  resume) resume ;;
  *) usage ;;
esac

# shellcheck shell=bash
# Talks to the running game server. Needs lib/aws.sh.

held='' # the server whose releases are blocked, if any

running_server() {
  home ec2 describe-instances --filters Name=tag:App,Values=tgw-server Name=instance-state-name,Values=running \
    --query 'Reservations[].Instances[].InstanceId' --output text
}

# on_server INSTANCE COMMAND returns 0 if it worked, 1 if it failed there, and 2 if the server could not be reached.
on_server() {
  local id status=Pending
  id=$(home ssm send-command --instance-ids "$1" --document-name AWS-RunShellScript --timeout-seconds 60 \
    --parameters "commands=[\"$2\"]" --query Command.CommandId --output text) || return 2
  while [[ $status =~ ^(Pending|InProgress|Delayed)$ ]]; do
    sleep "${POLL_SECONDS:-3}"
    # For its first moments a command cannot be found yet.
    status=$(home ssm get-command-invocation --command-id "$id" --instance-id "$1" --query Status --output text 2>/dev/null) ||
      status=Pending
  done
  [ "$status" != Success ] || return 0
  home ssm get-command-invocation --command-id "$id" --instance-id "$1" --query StandardErrorContent --output text >&2
  [ "$status" = Failed ] || return 2
  return 1
}

# block_releases keeps releases, nightly updates and restarts away until this script ends.
block_releases() {
  local server result=0
  server=$(running_server)
  [ -n "$server" ] || return 0
  [ "$(wc -w <<<"$server")" -eq 1 ] || die "more than one game server is running: $server"
  on_server "$server" '/opt/tgw/bin/hold start' || result=$?
  case $result in
    0) held=$server ;;
    1) die 'the server would not block releases, perhaps because one is under way' ;;
    2) confirm "The server $server does not answer commands, so no release can reach it either." ;;
  esac
}

# stop_game lets players hear that the server is restarting, instead of a silence when it is replaced.
stop_game() {
  [ -n "$held" ] || return 0
  on_server "$held" '/opt/tgw/bin/hold stop-game' || say 'The game could not be stopped cleanly. Going on.'
}

# allow_releases also starts the game again, for when a replacement was rolled back.
allow_releases() {
  local server=$held
  [ -n "$server" ] || return 0
  held=''
  case $(stack_status "$REGION" tgw-game) in
    *_IN_PROGRESS)
      say "tgw-game is still changing, so releases stay blocked for up to 90 minutes. Once it has settled, run: deploy.sh resume"
      return 0
      ;;
  esac
  grep -qw "$server" <<<"$(running_server)" || return 0 # it was replaced
  on_server "$server" '/opt/tgw/bin/hold end' || say 'Could not lift the block on releases. It lapses by itself within 90 minutes.'
}

# upload_server_files stores infra/server under its own hash, which the server checks before running any of it.
upload_server_files() {
  local archive=$private/server.tar.gz
  server_hash=$(server_archive "$infra" "$archive")
  if ! object_exists "server/$server_hash.tar.gz"; then
    home s3api put-object --bucket "$BUCKET" --key "server/$server_hash.tar.gz" --body "$archive" \
      --checksum-algorithm SHA256 --if-none-match '*' >/dev/null
  fi
}

# Old versions of the release document stay runnable, and permissions cannot leave them out.
remove_old_documents() {
  local version
  for version in $(home ssm list-document-versions --name tgw-release \
    --query 'DocumentVersions[?!IsDefaultVersion].DocumentVersion' --output text); do
    [ "$version" = None ] || home ssm delete-document --name tgw-release --document-version "$version"
  done
}

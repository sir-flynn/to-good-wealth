# shellcheck shell=bash
# Which bundle a new server installs: the one that the bucket's "current" object names. Needs lib/aws.sh and lib/stack.sh.

# While a replacement that names its own bundle is under way, this holds "OLD_COMMIT NEW_COMMIT OLD_SERVER", here and in the
# bucket. The bucket's copy lets "resume" settle a run that was cut off.
unsettled=$private/unsettled
UNSETTLED_KEY='unsettled-pointer'

# check_bundle COMMIT
check_bundle() {
  [[ $1 =~ ^[0-9a-f]{40}$ ]] || die 'give the full 40-character commit'
  object_exists "bundles/$1.tar.gz" || die 'that bundle is not stored. Run the Release workflow in upload-only mode first'
}

# check_installable COMMIT looks inside the bundle, because a new server would find out only after the old one had stopped.
check_installable() {
  local listing
  check_bundle "$1"
  home s3api get-object --bucket "$BUCKET" --key "bundles/$1.tar.gz" "$private/bundle.tar.gz" >/dev/null
  listing=$(tar --list --gzip <"$private/bundle.tar.gz") || die "the bundle for $1 is not a readable archive"
  rm "$private/bundle.tar.gz"
  grep -qx front <<<"$listing" ||
    die "the bundle for $1 is too old for these server scripts: it has no front desk. Choose a newer one, and if there is a server already, add --bundle COMMIT"
}

# pointed_at prints the commit that "current" names.
pointed_at() {
  home s3api get-object --bucket "$BUCKET" --key current "$private/pointed-at" >/dev/null &&
    tr -d '[:space:]' <"$private/pointed-at"
}

# point_to COMMIT
point_to() {
  printf '%s' "$1" >"$private/current"
  home s3api put-object --bucket "$BUCKET" --key current --body "$private/current" --content-type text/plain >/dev/null
}

# point_new_server_to COMMIT is for the replacement that is about to start, and goes back on it if that fails.
point_new_server_to() {
  local before server
  before=$(pointed_at) && [[ $before =~ ^[0-9a-f]{40}$ ]] || die 'the pointer does not name a bundle'
  server=$(server_of_stack) || die 'could not tell which server is there now'
  printf '%s %s %s\n' "$before" "$1" "$server" >"$unsettled"
  home s3api put-object --bucket "$BUCKET" --key "$UNSETTLED_KEY" --body "$unsettled" --content-type text/plain >/dev/null
  point_to "$1"
}

# settle_pointer puts the old bundle back if the old server is still the one in the stack, whatever went wrong and wherever
# this script was cut off. The stack's status alone could not tell: it reads the same before a change and after a good one.
# It fails, and changes nothing, while the stack is still changing or cannot be asked.
settle_pointer() {
  local old new server status now named
  read -r old new server <"$unsettled" || return 1
  status=$(stack_status "$REGION" tgw-game) || return 1
  if [[ $status == *_IN_PROGRESS ]]; then return 1; fi # a new server may be about to read the pointer
  now=$(server_of_stack) && named=$(pointed_at) || return 1
  if [ "$now" = "$server" ]; then
    if [ "$named" = "$new" ]; then # otherwise a release since then has moved it
      point_to "$old" || return 1
      say "The server was not replaced, so a new one would install $old again."
    fi
  else
    say "The server was replaced, so a new one would install $new too."
  fi
  home s3api delete-object --bucket "$BUCKET" --key "$UNSETTLED_KEY" >/dev/null || return 1
  rm "$unsettled"
}

# server_of_stack prints the server that the stack holds: the new one only once an update has succeeded.
server_of_stack() {
  local id
  id=$(home cloudformation describe-stacks --stack-name tgw-game \
    --query "Stacks[0].Outputs[?OutputKey=='ServerId'].OutputValue" --output text) && [[ $id == i-* ]] && echo "$id"
}

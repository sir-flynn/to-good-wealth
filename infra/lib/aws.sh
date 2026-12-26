# shellcheck shell=bash
# Every AWS call goes through here, so that none can reach an account other than the game's.

say() { printf '%s\n' "$*"; }

die() {
  printf 'Stopped: %s\n' "$*" >&2
  exit 1
}

confirm() {
  local answer
  printf '%s\nType yes to go ahead: ' "$1"
  read -r answer || true
  [ "$answer" = yes ] || die 'nothing more was changed'
}

# aws_in REGION ARGUMENTS... always names the profile, and so never falls back to the default one.
aws_in() {
  local region=$1
  shift
  aws --profile "$PROFILE" --region "$region" --no-cli-pager "$@"
}

home() { aws_in "$REGION" "$@"; }

check_account() {
  local name account arn
  # Any of these could send a command elsewhere, whatever the profile says.
  for name in $(compgen -v AWS_); do unset "$name"; done
  read -r account arn < <(home sts get-caller-identity --query '[Account, Arn]' --output text) ||
    die "the profile $PROFILE did not sign in. Run: aws login --profile $PROFILE"
  [ "$account" = "$ACCOUNT_ID" ] || die "the profile $PROFILE is for account $account, not the game's"
  [ "$arn" = "$OWNER_ARN" ] || die "signed in as $arn, but only $OWNER_ARN may deploy"
}

# object_exists KEY
object_exists() {
  local found
  found=$(home s3api list-objects-v2 --bucket "$BUCKET" --prefix "$1" --query "Contents[?Key=='$1'].Key" --output text) ||
    die 'could not look in the releases bucket'
  [ "$found" = "$1" ]
}

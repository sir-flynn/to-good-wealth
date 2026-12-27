# shellcheck shell=bash
# Gathers a stack's parameters in a private file, because a command line can be read by other programs. Needs lib/aws.sh.

parameters=$private/parameters.json

start_parameters() { echo '[]' >"$parameters"; }

add_parameter() {
  jq --argjson new "$1" '. + [$new]' "$parameters" >"$parameters.next"
  mv "$parameters.next" "$parameters"
}

give() { add_parameter "$(jq -n --arg k "$1" --arg v "$2" '{ParameterKey: $k, ParameterValue: $v}')"; }
keep() { add_parameter "$(jq -n --arg k "$1" '{ParameterKey: $k, UsePreviousValue: true}')"; }

# give_secret NAME FILE never puts the value on a command line.
give_secret() {
  jq --arg k "$1" --rawfile v "$2" '. + [{ParameterKey: $k, ParameterValue: ($v | rtrimstr("\n"))}]' "$parameters" >"$parameters.next"
  mv "$parameters.next" "$parameters"
}

# live_parameter REGION STACK NAME prints what a deployed stack was given.
live_parameter() {
  aws_in "$1" cloudformation describe-stacks --stack-name "$2" \
    --query "Stacks[0].Parameters[?ParameterKey=='$3'].ParameterValue" --output text
}

# give_alert_email asks once. After that it is known only to the stacks, never to the repository.
give_alert_email() {
  local email='' known
  for known in "$REGION tgw-game" "$EDGE_REGION tgw-edge"; do
    # shellcheck disable=SC2086 # a region and a stack
    if [ -z "$email" ] && [ "$(stack_status $known)" != none ]; then email=$(live_parameter $known AlertEmail); fi
    if [ "$email" = None ]; then email=''; fi # a stack that was prepared but never created
  done
  if [ -z "$email" ]; then
    printf 'Address for alarm emails (not on %s): ' "$DOMAIN"
    read -r email || true
  fi
  [[ $email =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || die 'that is not an email address'
  [[ $email != *@"$DOMAIN" && $email != *."$DOMAIN" ]] || die "an address on $DOMAIN would go quiet along with the site"
  give AlertEmail "$email"
}

give_zone() {
  local zones
  zones=$(home route53 list-hosted-zones-by-name --dns-name "$DOMAIN" \
    --query "HostedZones[?Name=='$DOMAIN.' && !(Config.PrivateZone)].Id" --output text)
  [ -n "$zones" ] && [ "$zones" != None ] || die "there is no hosted zone for $DOMAIN yet"
  [ "$(wc -w <<<"$zones")" -eq 1 ] || die "there is more than one hosted zone for $DOMAIN. Delete the unused one"
  give DomainName "$DOMAIN"
  give HostedZoneId "${zones#/hostedzone/}"
}

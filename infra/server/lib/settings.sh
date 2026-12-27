# shellcheck shell=bash
# Builds the environment file of the game servers and the front desk from Parameter Store. Needs lib/common.sh.

# write_settings FILE accepts only the settings and characters it knows, as systemd gives some others a meaning.
write_settings() {
  local settings key
  settings=$(aws ssm get-parameter --name /tgw/settings --query Parameter.Value --output text) ||
    die 'Could not read the game settings'
  key=$(aws ssm get-parameter --name /tgw/origin-key --with-decryption --query Parameter.Value --output text) ||
    die 'Could not read the origin key'
  if grep -Evqx '(PORT|TRUST_PROXY|MAX_ROOMS|ALLOWED_ORIGINS)=[A-Za-z0-9.,:/_-]*' <<<"$settings"; then
    die '/tgw/settings holds a line that is not a known setting'
  fi
  grep -q '^PORT=[0-9]' <<<"$settings" || die '/tgw/settings has no PORT'
  # An empty key would turn the check off, so it must never get as far as the game.
  [[ $key =~ ^[A-Za-z0-9+/=_-]{32,}(,[A-Za-z0-9+/=_-]{32,})?$ ]] || die '/tgw/origin-key is not one or two long keys'
  (umask 077 && printf '%s\nORIGIN_KEY=%s\n' "$settings" "$key" >"$1")
}

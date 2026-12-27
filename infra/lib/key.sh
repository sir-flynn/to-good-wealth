# shellcheck shell=bash
# The secret that proves a request came through our own CloudFront. It lives only in Parameter Store, encrypted, and passes
# through private files, never a command line. During a rotation it is two keys, "old,new". Needs lib/aws.sh.

KEY_NAME=/tgw/origin-key
key_file=$private/origin-key

key_exists() {
  [ "$(home ssm describe-parameters --parameter-filters "Key=Name,Values=$KEY_NAME" --query 'length(Parameters)' --output json)" = 1 ]
}

read_key() {
  home ssm get-parameter --name "$KEY_NAME" --with-decryption --query Parameter.Value --output text >"$key_file"
}

# save_key OVERWRITE stores what is in $key_file.
save_key() {
  jq -n --arg name "$KEY_NAME" --rawfile value "$key_file" --argjson overwrite "$1" \
    '{Name: $name, Type: "SecureString", Value: ($value | rtrimstr("\n")), Overwrite: $overwrite}' >"$private/put-key.json"
  home ssm put-parameter --cli-input-json "file://$private/put-key.json" >/dev/null
}

two_keys() { grep -q , "$key_file"; }

# keep_newest_key leaves one key in $key_file: CloudFront sends only one.
keep_newest_key() {
  sed 's/.*,//' "$key_file" >"$key_file.next"
  mv "$key_file.next" "$key_file"
}

create_key() {
  if key_exists; then
    say 'The origin key already exists.'
    return
  fi
  openssl rand -hex 32 >"$key_file"
  save_key false
  say 'The origin key is created.'
}

begin_rotation() {
  read_key
  if two_keys; then die 'a rotation is already under way. Finish it with: deploy.sh rotate-key finish'; fi
  { tr '\n' , <"$key_file" && openssl rand -hex 32; } >"$key_file.next"
  mv "$key_file.next" "$key_file"
  save_key true
  say 'The new key is stored beside the old one. Next: a full release, then deploy.sh edge once the older release has closed (6 hours at most), then deploy.sh rotate-key finish, then another full release.'
}

finish_rotation() {
  read_key
  two_keys || die 'there is no rotation to finish'
  confirm 'The old key is about to go. CloudFront must already send the new one (deploy.sh edge has finished).'
  keep_newest_key
  save_key true
  say 'Only the new key is stored. Now do a full release: until then the server still accepts the old one.'
}

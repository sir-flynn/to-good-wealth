# shellcheck shell=bash
# Operating system updates. Needs lib/common.sh.

# Without --releasever each image stays on the version it was made from, and reports nothing to do.
update_system() {
  dnf --assumeyes --quiet --releasever=latest upgrade &&
    date +%s >"$STATE/last-update"
}

# The command also exits 1 when it fails, so only its own words count as a yes.
reboot_needed() {
  local answer
  answer=$(dnf needs-restarting --reboothint 2>&1) && return 1
  grep -q 'Reboot is required' <<<"$answer" || die 'Could not tell whether a reboot is needed'
}

days_since_update() {
  echo $((($(date +%s) - $(cat "$STATE/last-update")) / 86400))
}

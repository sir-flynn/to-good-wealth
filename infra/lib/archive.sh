# shellcheck shell=bash
# server_archive INFRA_DIR FILE packs infra/server and prints its SHA-256. The same files always give the same hash.
server_archive() {
  tar --create --directory "$1/server" --sort=name --owner=0 --group=0 --numeric-owner --mtime=@0 --mode=u=rwX,go=rX . |
    gzip --no-name >"$2"
  sha256sum "$2" | cut -d ' ' -f 1
}

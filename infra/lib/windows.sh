# shellcheck shell=bash
# Lets the owner's script run in Git Bash on Windows, and does nothing anywhere else. Programs there end lines with a carriage
# return, and Git Bash turns an argument such as /tgw/origin-key into a Windows path unless told not to. With that switched
# off, the paths we really mean have to be Windows ones from the start.

case $OSTYPE in
  msys | cygwin)
    infra=$(cygpath --mixed "$infra")
    private=$(cygpath --mixed "$private")
    aws() { MSYS2_ARG_CONV_EXCL='*' command aws "$@" | tr -d '\r'; }
    jq() { MSYS2_ARG_CONV_EXCL='*' command jq --binary "$@"; }
    openssl() { command openssl "$@" | tr -d '\r'; }
    ;;
esac

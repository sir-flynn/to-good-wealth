#!/bin/bash
# Run once by user data, after it has checked this archive's hash. Sets up the game's user and the units, then starts
# bin/boot in the background, because it may need to reboot.
set -Eeuo pipefail
cd /opt/tgw
chown -R root:root .
chmod 755 bin/*
id tgw-game >/dev/null 2>&1 || useradd --system --no-create-home --shell /sbin/nologin tgw-game
mkdir -p /srv/tgw/releases /srv/tgw/front /var/lib/tgw /var/log/tgw
install -m 644 units/* /etc/systemd/system/
for unit in tgw-game@ tgw-front; do
  install -D -m 644 config/sandbox.conf "/etc/systemd/system/$unit.service.d/sandbox.conf"
done
install -m 644 config/logrotate.conf /etc/logrotate.d/tgw
install -D -m 644 config/journald.conf /etc/systemd/journald.conf.d/tgw.conf
systemctl restart systemd-journald.service
systemctl daemon-reload
systemctl enable --quiet tgw-boot.service
systemctl start --no-block tgw-boot.service

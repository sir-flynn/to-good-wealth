# An Amazon Linux 2023 machine as close to the real image as a container gets. No AWS command line is installed: `aws`,
# `cfn-signal` and `dnf` are stand-ins that only touch /fake.
FROM public.ecr.aws/amazonlinux/amazonlinux:2023
RUN dnf --assumeyes --quiet install systemd dnf-plugins-core jq tar gzip findutils diffutils openssl logrotate util-linux \
      shadow-utils iproute procps-ng amazon-ssm-agent amazon-cloudwatch-agent \
 && systemctl mask systemd-udevd.service systemd-udevd-control.socket systemd-udevd-kernel.socket systemd-resolved.service \
      systemd-networkd.service systemd-networkd.socket systemd-networkd-wait-online.service getty.target console-getty.service \
 && systemctl enable amazon-ssm-agent.service
# A certificate for the pretend public site.
RUN openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj /CN=game.test -addext subjectAltName=DNS:game.test \
      -keyout /etc/pki/game.test.key -out /etc/pki/ca-trust/source/anchors/game.test.pem 2>/dev/null \
 && update-ca-trust
COPY fakes/aws fakes/dnf /usr/local/bin/
COPY fakes/cfn-signal /opt/aws/bin/cfn-signal
COPY fakes/network.py /usr/local/lib/fake-network.py
COPY fakes/fake-network.service fakes/user-data.service /etc/systemd/system/
COPY fakes/ssm-agent.conf /etc/systemd/system/amazon-ssm-agent.service.d/fake.conf
RUN chmod 755 /usr/local/bin/aws /usr/local/bin/dnf /opt/aws/bin/cfn-signal \
 && systemctl enable fake-network.service user-data.service
CMD ["/usr/sbin/init"]

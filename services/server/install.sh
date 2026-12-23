#!/bin/bash
# Put the whole stack on a new Ubuntu or Debian server, as root. docs/hosting.md explains how.
#
#   curl -fsSL https://raw.githubusercontent.com/ael-mouz/ft_transcendence/master/services/server/install.sh | bash
#
# SITE_DOMAIN is the address of the site. Without it, the server gets one made from its IP address.
# Run it again to update to the newest version. Players, scores and passwords stay.
set -euo pipefail

repository=${REPOSITORY:-https://github.com/ael-mouz/ft_transcendence.git}
folder=/opt/ft_transcendence
# Not set while a server starts for the first time. The database is in this folder.
export HOME=/root

[ "$(id -u)" = 0 ] || { echo "Run this as root" >&2; exit 1; }
memory=$(awk '/^MemTotal/ { print int($2 / 1024) }' /proc/meminfo)
[ "$memory" -ge 7000 ] || { echo "The stack needs 8 GB of memory, and this server has $memory MB" >&2; exit 1; }

echo "== Programs"
export DEBIAN_FRONTEND=noninteractive
apt-get -o DPkg::Lock::Timeout=300 update -q
apt-get -o DPkg::Lock::Timeout=300 install -qy ca-certificates curl git make
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh

# Building the images needs more memory than running them
if [ -z "$(swapon --show)" ]; then
    fallocate -l 4G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
    swapon /swapfile
    echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi

echo "== Project"
if [ -d "$folder/.git" ]; then
    git -C "$folder" pull --ff-only
else
    git clone "$repository" "$folder"
fi
cd "$folder"

setting() { # name, value, file
    sed -i "s|^$1=.*|$1=$2|" "$3"
}

if [ ! -f .env ]; then
    if [ -z "${SITE_DOMAIN:-}" ]; then
        address=$(curl -4fsS https://checkip.amazonaws.com)
        SITE_DOMAIN=${address//./-}.sslip.io
    fi
    cp .env.example .env.new
    chmod 600 .env.new
    while read -r name value; do
        setting "$name" "$value" .env.new
    done <<END
SITE_DOMAIN $SITE_DOMAIN
HOST_IP $SITE_DOMAIN
FRONTEND_HOST https://$SITE_DOMAIN
POSTGRES_HOST data-base
POSTGRES_PORT 5432
POSTGRES_DB transcendence
POSTGRES_USER transcendence
DJANGO_SETTINGS_MODULE ft_transcendence.settings
DJANGO_SUPERUSER_USERNAME admin
DJANGO_SUPERUSER_EMAIL admin@$SITE_DOMAIN
FORTYTWO_REDIRECT_URI https://$SITE_DOMAIN/api/social/42/callback
GOOGLE_REDIRECT_URI https://$SITE_DOMAIN/api/social/google/callback
GITHUB_REDIRECT_URI https://$SITE_DOMAIN/api/social/github/callback
GF_SECURITY_ADMIN_USER admin
GF_SERVER_HTTP_PORT 3002
GF_SERVER_PROTOCOL https
GF_SERVER_CERT_FILE /etc/grafana/certs/server.crt
GF_SERVER_CERT_KEY /etc/grafana/certs/server.key
MEM_LIMIT 2g
REDIS_ADDR redis://redis:6379
END
    mv .env.new .env
fi
SITE_DOMAIN=$(sed -n 's/^SITE_DOMAIN=//p' .env)

[ -f app/front-end/.env ] || cp app/front-end/.env.example app/front-end/.env
setting NEXT_PUBLIC_BACKEND_HOST "https://$SITE_DOMAIN" app/front-end/.env
setting NEXT_PUBLIC_BACKEND_WS_HOST "wss://$SITE_DOMAIN" app/front-end/.env

echo "== Images, then containers"
make build
make up

echo "== Waiting for the site"
for _ in $(seq 60); do
    if curl -fsS -o /dev/null "https://$SITE_DOMAIN/api/health" 2>/dev/null; then
        echo "The site is ready: https://$SITE_DOMAIN"
        exit 0
    fi
    sleep 5
done
echo "The containers run, but https://$SITE_DOMAIN does not answer yet." >&2
echo "Check that ports 80 and 443 are open at your hosting provider, then: docker logs caddy" >&2
exit 1

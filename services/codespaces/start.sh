#!/bin/bash
# Runs every time a codespace starts: starts the containers and waits for the site
set -euo pipefail
cd "$(dirname "$0")/../.."

# Docker starts at the same time as this script
until docker info >/dev/null 2>&1; do
    sleep 2
done

make up || true # Tried again below
for _ in $(seq 120); do
    if curl -fsS -m 5 -o /dev/null http://localhost:8000/api/health 2>/dev/null; then
        make up # After a restart, everything starts at once, and Docker can give up on a container
        echo "The site is ready: https://$CODESPACE_NAME-8000.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
        exit 0
    fi
    sleep 5
done
echo "The containers run, but the site does not answer yet. See: docker ps" >&2
exit 1

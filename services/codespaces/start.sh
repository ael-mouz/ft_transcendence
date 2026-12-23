#!/bin/bash
# Runs every time a codespace starts: starts the containers and waits for the site
set -euo pipefail
cd "$(dirname "$0")/../.."

make up
for _ in $(seq 60); do
    if curl -fsS -o /dev/null http://localhost:8000/api/health 2>/dev/null; then
        echo "The site is ready: https://$CODESPACE_NAME-8000.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
        exit 0
    fi
    sleep 5
done
echo "The containers run, but the site does not answer yet. See: docker ps" >&2
exit 1

#!/bin/sh
# Start the back end on a hosting platform. Keep it to one process: live matches are held in memory.
set -e

python manage.py migrate --noinput
python tools/scripts/achievements.py
# Nobody is connected yet, so clear online counters left by an unclean shutdown.
python manage.py shell -c "from authentication.models import User; User.objects.update(is_online=0)"

exec daphne -b 0.0.0.0 -p "${PORT:-8000}" --proxy-headers ft_transcendence.asgi:application

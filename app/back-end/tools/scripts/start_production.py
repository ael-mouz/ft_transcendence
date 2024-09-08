"""Prepare the database and start the server on a hosting platform.

Everything runs in one process. Starting Django once keeps wake-ups short on small servers, and
live matches are held in memory, so there must never be a second server process.
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ft_transcendence.settings")

import django

django.setup()

from daphne.cli import CommandLineInterface
from django.core.management import call_command

from authentication.models import User


def main():
    call_command("migrate", interactive=False)
    # Adds the achievements that do not exist yet when it is imported.
    import achievements  # noqa: F401

    # Nobody is connected yet, so clear online counters left by an unclean shutdown.
    User.objects.filter(is_online__gt=0).update(is_online=0)

    CommandLineInterface().run(
        ["-b", "0.0.0.0", "-p", os.environ.get("PORT", "8000"), "--proxy-headers",
         "ft_transcendence.asgi:application"]
    )


if __name__ == "__main__":
    main()

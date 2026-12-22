from django.conf import settings

from dashboards.models import Notification
from dashboards.notify import notify

LINK = "/game?party="


def invite(user, friend, party_id):
    """Tell a friend that a party waits for them. The newest invitation replaces older ones."""
    link = f"{settings.FRONTEND_HOST}{LINK}"
    Notification.objects.filter(
        user=friend, action_by=user.username, link__startswith=link
    ).delete()
    notify(
        friend,
        title="Party invite",
        message=f"{user.username} invited you to their party.",
        image_url=user.image_url or user.dft_img,
        link=f"{link}{party_id}",
        is_match_notif=True,
        action_by=user.username,
    )


def forget_invitation(user, party_id):
    """The notification of an answered invitation has no use any more."""
    Notification.objects.filter(user=user, link__endswith=f"{LINK}{party_id}").delete()

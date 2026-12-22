from django.conf import settings

from authentication.models import User
from dashboards.models import Notification
from dashboards.notify import push
from game.invitations import are_friends


def find_friend(user, username):
    friend = User.objects.filter(username=username).first()
    return friend if friend and are_friends(user.id, friend.id) else None


def invite(user, friend, room_id):
    """Tell a friend that a room waits for them."""
    notification = Notification.objects.create(
        user=friend,
        title="Light trails invite",
        message=f"{user.username} wants to ride against you in light trails.",
        image_url=user.image_url or user.dft_img,
        link=f"{settings.FRONTEND_HOST}/game/trails/play?room={room_id}",
        is_match_notif=True,
        action_by=user.username,
    )
    push(
        friend,
        notification.notification_id,
        title=notification.title,
        message=notification.message,
        link=notification.link,
    )

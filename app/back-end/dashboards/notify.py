from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import Notification


def notify(user, **fields):
    """Save a notification and show it to the user straight away if they are online."""
    notification = Notification.objects.create(user=user, **fields)
    push(user, notification.notification_id, title=notification.title,
         message=notification.message, link=notification.link)
    return notification


def push(user, notification_id=None, **details):
    """Tell the user's open pages that their list of notifications has changed."""
    async_to_sync(get_channel_layer().group_send)(
        f"user_{user.id}",
        {
            "type": "send_notification",
            "notification_id": notification_id,
            "count": Notification.objects.filter(user=user).count(),
            **details,
        },
    )

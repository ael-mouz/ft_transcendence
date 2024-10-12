from django.urls import re_path

from .consumers import TrailsConsumer

websocket_urlpatterns = [
    re_path(r"ws/trails/$", TrailsConsumer.as_asgi()),
]

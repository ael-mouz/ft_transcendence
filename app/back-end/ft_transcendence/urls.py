"""
URL configuration for ft_transcendence project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

import secrets

from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from django.http import JsonResponse
from django.views import defaults
from django_prometheus.exports import ExportToDjangoView

from authentication.views import RefreshView

def default_handler(request, *args, **kwargs):
    return JsonResponse({"error": ["Not found"]}, status=404)

def server_error(request):
    """The front end reads JSON, and people read the admin site."""
    if request.path.startswith("/admin/"):
        return defaults.server_error(request)
    return JsonResponse({"error": ["Something went wrong on the server"]}, status=500)

def metrics(request):
    token = settings.METRICS_TOKEN
    if token and not secrets.compare_digest(
        request.headers.get("Authorization", "").encode(), f"Bearer {token}".encode()
    ):
        return JsonResponse({"error": ["Unauthorized"]}, status=401)
    return ExportToDjangoView(request)

def health(request):
    return JsonResponse({"status": "ok"})

handler500 = "ft_transcendence.urls.server_error"

urlpatterns = [
    path("api/health", health, name="health"),
    path("admin/", admin.site.urls),
    path("api/", include("authentication.urls")),
    path("api/", include("dashboards.urls")),
    path("api/", include("game.urls")),
    path("api/", include("compu_ai.urls")),
    path("api/", include("stats.urls")),
    path("api/", include("trails.urls")),
    path("api/", include("chat.urls")),
    path("api/", include("privacy.urls")),
    path("api/", include("party.urls")),
    path("api/", include("career.urls")),
    path("api/", include("blockchain.urls")),
    path("api/refresh", RefreshView.as_view(), name="token_refresh"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/schema/swagger/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger"),
    path( "api/schema/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.METRICS_ENABLED:
    urlpatterns.append(path("metrics", metrics, name="prometheus-django-metrics"))

urlpatterns.append(re_path(r'^(?!admin).*$', default_handler))

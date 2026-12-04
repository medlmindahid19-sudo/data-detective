from django.urls import path
from . import views
urlpatterns = [path("anomalies/<int:pk>/resolve/", views.Resolve.as_view()),
    path("anomalies/<int:pk>/source/", views.Source.as_view()), path("anomalies/<int:pk>/replay/", views.Replay.as_view())]

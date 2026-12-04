from django.urls import path
from . import views
urlpatterns = [path("datasets/", views.DatasetList.as_view()), path("datasets/<int:pk>/", views.DatasetDetail.as_view())]

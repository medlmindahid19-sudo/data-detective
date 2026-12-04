from django.urls import path
from . import views
urlpatterns = [path("datasets/<int:pk>/analyze/", views.RunAnalysis.as_view()),
    path("analyses/", views.AnalysisList.as_view()), path("analyses/<int:pk>/", views.AnalysisDetail.as_view())]

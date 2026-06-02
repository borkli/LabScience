from django.urls import path

from .views import AnalysisRunDetailView, DatasetAnalysisRunListCreateView, ExperimentAnalysisRunListView

urlpatterns = [
    path(
        "experiments/<uuid:experiment_id>/analysis-runs/",
        ExperimentAnalysisRunListView.as_view(),
        name="experiment-analysis-run-list",
    ),
    path(
        "datasets/<uuid:dataset_id>/analysis-runs/",
        DatasetAnalysisRunListCreateView.as_view(),
        name="dataset-analysis-run-list",
    ),
    path("analysis-runs/<uuid:pk>/", AnalysisRunDetailView.as_view(), name="analysis-run-detail"),
]

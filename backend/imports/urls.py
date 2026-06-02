from django.urls import path

from .views import (
    DatasetConfirmNormalizationView,
    DatasetDetailView,
    DatasetApplyTemplateView,
    DatasetNormalizationPreviewView,
    DatasetMappingPreviewView,
    DatasetMappingUpdateView,
    DatasetSaveTemplateView,
    ExperimentDatasetListCreateView,
    ExperimentSourceFileListCreateView,
    TemplateArchiveView,
    TemplateDetailView,
    TemplateListCreateView,
    SourceFileArchiveView,
    SourceFileDetailView,
)

urlpatterns = [
    path(
        "experiments/<uuid:experiment_id>/source-files/",
        ExperimentSourceFileListCreateView.as_view(),
        name="experiment-source-file-list",
    ),
    path(
        "experiments/<uuid:experiment_id>/datasets/",
        ExperimentDatasetListCreateView.as_view(),
        name="experiment-dataset-list",
    ),
    path("source-files/<uuid:pk>/", SourceFileDetailView.as_view(), name="source-file-detail"),
    path("source-files/<uuid:pk>/archive/", SourceFileArchiveView.as_view(), name="source-file-archive"),
    path("datasets/<uuid:pk>/", DatasetDetailView.as_view(), name="dataset-detail"),
    path("datasets/<uuid:pk>/mapping-preview/", DatasetMappingPreviewView.as_view(), name="dataset-mapping-preview"),
    path(
        "datasets/<uuid:pk>/normalization-preview/",
        DatasetNormalizationPreviewView.as_view(),
        name="dataset-normalization-preview",
    ),
    path(
        "datasets/<uuid:pk>/confirm/",
        DatasetConfirmNormalizationView.as_view(),
        name="dataset-confirm-normalization",
    ),
    path("datasets/<uuid:pk>/apply-template/", DatasetApplyTemplateView.as_view(), name="dataset-apply-template"),
    path("datasets/<uuid:pk>/save-template/", DatasetSaveTemplateView.as_view(), name="dataset-save-template"),
    path("datasets/<uuid:pk>/mapping/", DatasetMappingUpdateView.as_view(), name="dataset-mapping"),
    path("templates/", TemplateListCreateView.as_view(), name="template-list"),
    path("templates/<uuid:pk>/", TemplateDetailView.as_view(), name="template-detail"),
    path("templates/<uuid:pk>/archive/", TemplateArchiveView.as_view(), name="template-archive"),
]

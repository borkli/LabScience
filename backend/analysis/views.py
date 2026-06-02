from django.db.models import Count, QuerySet
from rest_framework import generics, status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from imports.models import Dataset
from studies.access import visible_study_filter
from studies.models import Experiment, Study

from .models import AnalysisRun
from .serializers import AnalysisRunCreateSerializer, AnalysisRunDetailSerializer, AnalysisRunSerializer
from .services import DescriptiveStatisticsAnalysisService


class ExperimentAnalysisRunListView(generics.ListAPIView):
    """
    List analysis runs created for datasets inside the selected experiment.
    """

    serializer_class = AnalysisRunSerializer

    def get_queryset(self) -> QuerySet[AnalysisRun]:
        experiment = self._get_experiment()
        return (
            AnalysisRun.objects.filter(dataset__experiment=experiment)
            .select_related("dataset", "dataset__source_file")
            .annotate(computed_results_count=Count("computed_results"))
            .order_by("-created_at")
        )

    def _get_experiment(self) -> Experiment:
        experiment = (
            Experiment.objects.filter(
                id=self.kwargs["experiment_id"],
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
            )
            .select_related("study")
            .first()
        )
        if experiment is None:
            raise NotFound("Эксперимент не найден.")
        return experiment


class DatasetAnalysisRunListCreateView(generics.ListCreateAPIView):
    """
    List analysis runs for a confirmed table or start a new descriptive statistics run.
    """

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AnalysisRunCreateSerializer
        return AnalysisRunSerializer

    def get_queryset(self) -> QuerySet[AnalysisRun]:
        dataset = self._get_dataset()
        return (
            AnalysisRun.objects.filter(dataset=dataset)
            .select_related("dataset", "dataset__source_file")
            .annotate(computed_results_count=Count("computed_results"))
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        dataset = self._get_dataset()
        analysis_run = DescriptiveStatisticsAnalysisService(dataset=dataset, started_by=request.user).run()
        read_serializer = AnalysisRunDetailSerializer(analysis_run, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_201_CREATED)

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file")
            .filter(id=self.kwargs["dataset_id"])
            .first()
        )
        if dataset is None:
            raise NotFound("Таблица не найдена.")
        return dataset


class AnalysisRunDetailView(generics.RetrieveAPIView):
    """
    Retrieve a descriptive statistics run with computed results.
    """

    serializer_class = AnalysisRunDetailSerializer

    def get_queryset(self) -> QuerySet[AnalysisRun]:
        return (
            AnalysisRun.objects.filter(
                dataset__experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user))
            )
            .select_related("dataset", "dataset__experiment", "dataset__experiment__study", "dataset__source_file")
            .prefetch_related("computed_results")
            .annotate(computed_results_count=Count("computed_results"))
            .order_by("-created_at")
        )

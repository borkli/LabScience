from django.db.models import Count, QuerySet
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from studies.access import visible_study_filter
from studies.models import Experiment, Study

from .models import Dataset, DatasetTemplate, SourceFile
from .serializers import (
    DatasetCreateSerializer,
    DatasetNormalizationPreviewBuildSerializer,
    DatasetNormalizationPreviewSerializer,
    DatasetMappingPreviewSerializer,
    DatasetMappingUpdateSerializer,
    DatasetSerializer,
    DatasetApplyTemplateSerializer,
    DatasetTemplateCreateSerializer,
    DatasetTemplateSaveSerializer,
    DatasetTemplateSerializer,
    DatasetTemplateUpdateSerializer,
    SourceFileSerializer,
    SourceFileUploadSerializer,
)
from .services import (
    DatasetNormalizationConfirmService,
    DatasetNormalizationPreviewService,
    DatasetApplyTemplateService,
    DatasetSheetPreviewService,
    DatasetTemplateArchiveService,
    DatasetTemplateSaveService,
    SourceFileArchiveService,
)


class ExperimentSourceFileListCreateView(generics.ListCreateAPIView):
    """
    List uploaded source files for an experiment or upload a new Excel source file.
    """

    def get_serializer_class(self):
        if self.request.method == "POST":
            return SourceFileUploadSerializer
        return SourceFileSerializer

    def get_queryset(self) -> QuerySet[SourceFile]:
        experiment = self._get_experiment()
        return (
            SourceFile.objects.filter(experiment=experiment, deleted_at__isnull=True)
            .select_related("experiment", "uploaded_by")
            .order_by("-created_at")
        )

    @extend_schema(responses={201: SourceFileSerializer})
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer: SourceFileUploadSerializer) -> None:
        serializer.save(
            experiment=self._get_experiment(),
            uploaded_by=self.request.user,
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        read_serializer = SourceFileSerializer(serializer.instance, context=self.get_serializer_context())
        headers = self.get_success_headers(read_serializer.data)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def _get_experiment(self) -> Experiment:
        experiment_id = self.kwargs["experiment_id"]
        experiment = (
            Experiment.objects.filter(
                id=experiment_id,
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
            )
            .select_related("study")
            .first()
        )
        if experiment is None:
            raise NotFound("Эксперимент не найден.")
        return experiment


class SourceFileDetailView(generics.RetrieveAPIView):
    """
    Retrieve a previously uploaded source file with preview metadata.
    """

    serializer_class = SourceFileSerializer

    def get_queryset(self) -> QuerySet[SourceFile]:
        return (
            SourceFile.objects.filter(
                experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)),
                deleted_at__isnull=True,
            )
            .select_related("experiment", "uploaded_by")
            .order_by("-created_at")
        )


class SourceFileArchiveView(generics.GenericAPIView):
    """
    Hide an uploaded source file from the experiment workspace without breaking linked records.
    """

    serializer_class = SourceFileSerializer

    def delete(self, request, *args, **kwargs):
        source_file = self._get_source_file()
        archived_source_file = SourceFileArchiveService(source_file=source_file).archive()
        serializer = self.get_serializer(archived_source_file)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def _get_source_file(self) -> SourceFile:
        source_file = (
            SourceFile.objects.filter(
                experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)),
                deleted_at__isnull=True,
            )
            .select_related("experiment", "uploaded_by")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if source_file is None:
            raise NotFound("Файл не найден.")
        return source_file


class ExperimentDatasetListCreateView(generics.ListCreateAPIView):
    """
    List datasets in an experiment or create a draft dataset from a selected workbook sheet.
    """

    def get_serializer_class(self):
        if self.request.method == "POST":
            return DatasetCreateSerializer
        return DatasetSerializer

    def get_queryset(self) -> QuerySet[Dataset]:
        experiment = self._get_experiment()
        return (
            Dataset.objects.filter(experiment=experiment)
            .select_related("experiment", "experiment__study", "source_file", "template")
            .order_by("-created_at")
        )

    @extend_schema(responses={201: DatasetSerializer})
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer: DatasetCreateSerializer) -> None:
        serializer.save(experiment=self._get_experiment())

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={**self.get_serializer_context(), "experiment": self._get_experiment()})
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        read_serializer = DatasetSerializer(serializer.instance, context=self.get_serializer_context())
        headers = self.get_success_headers(read_serializer.data)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def _get_experiment(self) -> Experiment:
        experiment_id = self.kwargs["experiment_id"]
        experiment = (
            Experiment.objects.filter(
                id=experiment_id,
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
            )
            .select_related("study")
            .first()
        )
        if experiment is None:
            raise NotFound("Эксперимент не найден.")
        return experiment


class DatasetDetailView(generics.RetrieveAPIView):
    """
    Retrieve a dataset with source and routing metadata.
    """

    serializer_class = DatasetSerializer

    def get_queryset(self) -> QuerySet[Dataset]:
        return (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .order_by("-created_at")
        )


class DatasetMappingPreviewView(generics.RetrieveAPIView):
    """
    Return workbook rows for the dataset-selected sheet to drive manual role mapping.
    """

    serializer_class = DatasetMappingPreviewSerializer

    def get_object(self):
        dataset = self._get_dataset()
        preview_data = DatasetSheetPreviewService(dataset).build_preview()
        return {
            "dataset": dataset,
            **preview_data,
        }

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if dataset is None:
            raise NotFound("Датасет не найден.")
        return dataset


class DatasetMappingUpdateView(generics.UpdateAPIView):
    """
    Persist mapping configuration for the selected dataset sheet.
    """

    http_method_names = ["patch", "options", "head"]
    serializer_class = DatasetMappingUpdateSerializer

    def get_queryset(self) -> QuerySet[Dataset]:
        return (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .order_by("-created_at")
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        read_serializer = DatasetSerializer(instance, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_200_OK)


class DatasetNormalizationPreviewView(generics.GenericAPIView):
    """
    Return a normalized preview based on the dataset mapping configuration.
    """

    serializer_class = DatasetNormalizationPreviewSerializer

    def get(self, request, *args, **kwargs):
        dataset = self._get_dataset()
        payload = DatasetNormalizationPreviewService(dataset).build_preview()
        serializer = self.get_serializer(payload)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, *args, **kwargs):
        dataset = self._get_dataset()
        serializer = DatasetNormalizationPreviewBuildSerializer(instance=dataset, data=request.data)
        serializer.is_valid(raise_exception=True)

        mapping_config = dict(dataset.mapping_config)
        mapping_config["header_row_index"] = serializer.validated_data["header_row_index"]
        mapping_config["columns"] = serializer.validated_data["columns"]
        normalization = serializer.validated_data.get("normalization")
        if normalization:
            mapping_config["normalization"] = normalization
        analysis_settings = serializer.validated_data.get("analysis_settings")
        if analysis_settings:
            mapping_config["analysis_settings"] = analysis_settings

        payload = DatasetNormalizationPreviewService(dataset=dataset, mapping_config=mapping_config).build_preview()
        read_serializer = self.get_serializer(payload)
        return Response(read_serializer.data, status=status.HTTP_200_OK)

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if dataset is None:
            raise NotFound("Датасет не найден.")
        return dataset


class DatasetConfirmNormalizationView(generics.GenericAPIView):
    """
    Persist the normalized payload and mark the dataset as validated.
    """

    serializer_class = DatasetSerializer

    def post(self, request, *args, **kwargs):
        dataset = self._get_dataset()
        confirmed_dataset = DatasetNormalizationConfirmService(dataset=dataset).confirm()
        serializer = self.get_serializer(confirmed_dataset)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if dataset is None:
            raise NotFound("Датасет не найден.")
        return dataset


class TemplateListCreateView(generics.ListCreateAPIView):
    """
    List reusable templates visible in the current research scope or create a new template shell.
    """

    def get_serializer_class(self):
        if self.request.method == "POST":
            return DatasetTemplateCreateSerializer
        return DatasetTemplateSerializer

    def get_queryset(self) -> QuerySet[DatasetTemplate]:
        queryset = (
            DatasetTemplate.objects.filter(
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
                archived_at__isnull=True,
            )
            .annotate(datasets_count=Count("datasets", distinct=True))
            .select_related("study", "created_by")
            .order_by("-updated_at", "-created_at")
        )
        study_id = self.request.query_params.get("study_id")
        search = self.request.query_params.get("search")
        if study_id:
            queryset = queryset.filter(study_id=study_id)
        if search:
            queryset = queryset.filter(title__icontains=search)
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        template = serializer.save()
        read_serializer = DatasetTemplateSerializer(template, context=self.get_serializer_context())
        headers = self.get_success_headers(read_serializer.data)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class TemplateDetailView(generics.RetrieveUpdateAPIView):
    """
    Retrieve or edit a reusable table template.
    """

    http_method_names = ["get", "patch", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return DatasetTemplateUpdateSerializer
        return DatasetTemplateSerializer

    def get_queryset(self) -> QuerySet[DatasetTemplate]:
        return (
            DatasetTemplate.objects.filter(
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
                archived_at__isnull=True,
            )
            .annotate(datasets_count=Count("datasets", distinct=True))
            .select_related("study", "created_by")
            .order_by("-updated_at", "-created_at")
        )

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        read_serializer = DatasetTemplateSerializer(instance, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_200_OK)


class TemplateArchiveView(generics.GenericAPIView):
    """
    Archive a reusable template without removing historical datasets and runs.
    """

    serializer_class = DatasetTemplateSerializer

    def delete(self, request, *args, **kwargs):
        template = self._get_template()
        archived_template = DatasetTemplateArchiveService(template=template).archive()
        serializer = self.get_serializer(archived_template)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def _get_template(self) -> DatasetTemplate:
        template = (
            DatasetTemplate.objects.filter(
                study__in=Study.objects.filter(visible_study_filter(self.request.user)),
                archived_at__isnull=True,
            )
            .annotate(datasets_count=Count("datasets", distinct=True))
            .select_related("study", "created_by")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if template is None:
            raise NotFound("Шаблон не найден.")
        return template


class DatasetSaveTemplateView(generics.GenericAPIView):
    """
    Create a reusable template from the current dataset mapping or update an existing linked template.
    """

    serializer_class = DatasetTemplateSaveSerializer

    def post(self, request, *args, **kwargs):
        dataset = self._get_dataset()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        template = self._resolve_template(serializer.validated_data, dataset)
        saved_template = DatasetTemplateSaveService(
            dataset=dataset,
            created_by=request.user,
            title=serializer.validated_data.get("title"),
            description=serializer.validated_data.get("description", ""),
            template=template,
        ).save()
        read_serializer = DatasetTemplateSerializer(saved_template, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_200_OK)

    def _resolve_template(self, validated_data, dataset: Dataset) -> DatasetTemplate | None:
        template_id = validated_data.get("template_id")
        if template_id is None:
            return None
        template = (
            DatasetTemplate.objects.filter(
                id=template_id,
                study=dataset.experiment.study,
                archived_at__isnull=True,
            )
            .select_related("study")
            .first()
        )
        if template is None:
            raise NotFound("Шаблон не найден.")
        return template

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if dataset is None:
            raise NotFound("Датасет не найден.")
        return dataset


class DatasetApplyTemplateView(generics.GenericAPIView):
    """
    Replace the current dataset configuration with a selected reusable template.
    """

    serializer_class = DatasetApplyTemplateSerializer

    def post(self, request, *args, **kwargs):
        dataset = self._get_dataset()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        template = self._get_template(dataset=dataset, template_id=serializer.validated_data["template_id"])
        updated_dataset = DatasetApplyTemplateService(dataset=dataset, template=template).apply()
        read_serializer = DatasetSerializer(updated_dataset, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_200_OK)

    def _get_dataset(self) -> Dataset:
        dataset = (
            Dataset.objects.filter(experiment__study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("experiment", "experiment__study", "source_file", "template")
            .filter(id=self.kwargs["pk"])
            .first()
        )
        if dataset is None:
            raise NotFound("Таблица не найдена.")
        return dataset

    def _get_template(self, *, dataset: Dataset, template_id) -> DatasetTemplate:
        template = (
            DatasetTemplate.objects.filter(
                id=template_id,
                study=dataset.experiment.study,
                archived_at__isnull=True,
            )
            .select_related("study")
            .first()
        )
        if template is None:
            raise NotFound("Шаблон не найден.")
        return template

from django.db.models import Count, Q
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .access import is_admin, is_manager, visible_study_filter
from .models import Experiment, Study
from .serializers import (
    ExperimentSerializer,
    ExperimentWriteSerializer,
    StudySerializer,
    StudyWriteSerializer,
)


class StudyViewSet(viewsets.ModelViewSet):
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.action in ("create", "partial_update", "update"):
            return StudyWriteSerializer
        return StudySerializer

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Study.objects.none()

        queryset = (
            Study.objects.filter(visible_study_filter(self.request.user))
            .select_related("department", "department__organization", "created_by")
            .annotate(
                experiments_count=Count("experiments", distinct=True),
                datasets_count=Count("experiments__datasets", distinct=True),
            )
        )

        return self._apply_filters(queryset)

    def _apply_filters(self, queryset):
        params = self.request.query_params
        search = params.get("search")
        status_filter = params.get("status")
        department_id = params.get("department_id")
        created_by = params.get("created_by")
        ordering = params.get("ordering")

        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(description__icontains=search))

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        if department_id:
            if is_admin(self.request.user) or is_manager(self.request.user):
                queryset = queryset.filter(department_id=department_id)
            else:
                raise PermissionDenied("Фильтр по подразделению недоступен для текущей роли.")

        if created_by:
            if is_admin(self.request.user) or is_manager(self.request.user):
                queryset = queryset.filter(created_by_id=created_by)
            else:
                raise PermissionDenied("Фильтр по создателю недоступен для текущей роли.")

        allowed_ordering = {
            "created_at",
            "-created_at",
            "updated_at",
            "-updated_at",
            "title",
            "-title",
            "status",
            "-status",
        }
        if ordering in allowed_ordering:
            queryset = queryset.order_by(ordering)

        if not ordering:
            queryset = queryset.order_by("-created_at")

        return queryset

    def create(self, request, *args, **kwargs):
        write_serializer = self.get_serializer(data=request.data)
        write_serializer.is_valid(raise_exception=True)
        instance = write_serializer.save()
        read_serializer = StudySerializer(instance, context=self.get_serializer_context())
        headers = self.get_success_headers(read_serializer.data)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        write_serializer = self.get_serializer(instance, data=request.data, partial=True)
        write_serializer.is_valid(raise_exception=True)
        instance = write_serializer.save()
        read_serializer = StudySerializer(instance, context=self.get_serializer_context())
        return Response(read_serializer.data)

    def perform_destroy(self, instance):
        instance.status = Study.Status.ARCHIVED
        instance.save(update_fields=("status", "updated_at"))

    @extend_schema(request=None, responses={200: StudySerializer})
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        study = self.get_object()
        study.status = Study.Status.ACTIVE
        study.save(update_fields=("status", "updated_at"))
        return Response(StudySerializer(study, context=self.get_serializer_context()).data)

    @extend_schema(request=None, responses={200: StudySerializer})
    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        study = self.get_object()
        study.status = Study.Status.ARCHIVED
        study.save(update_fields=("status", "updated_at"))
        return Response(StudySerializer(study, context=self.get_serializer_context()).data)

    @extend_schema(responses={200: ExperimentSerializer})
    @action(detail=True, methods=["get", "post"])
    def experiments(self, request, pk=None):
        study = self.get_object()

        if request.method == "GET":
            queryset = self._apply_experiment_filters(
                study.experiments.select_related("study").annotate(
                    datasets_count=Count("datasets", distinct=True),
                    analysis_runs_count=Count("datasets__analysis_runs", distinct=True),
                )
            )
            page = self.paginate_queryset(queryset)
            if page is not None:
                serializer = ExperimentSerializer(page, many=True, context=self.get_serializer_context())
                return self.get_paginated_response(serializer.data)

            serializer = ExperimentSerializer(queryset, many=True, context=self.get_serializer_context())
            return Response(serializer.data)

        write_serializer = ExperimentWriteSerializer(data=request.data, context=self.get_serializer_context())
        write_serializer.is_valid(raise_exception=True)
        experiment = write_serializer.save(study=study)
        read_serializer = ExperimentSerializer(experiment, context=self.get_serializer_context())
        return Response(read_serializer.data, status=status.HTTP_201_CREATED)

    def _apply_experiment_filters(self, queryset):
        params = self.request.query_params
        search = params.get("search")
        status_filter = params.get("status")
        started_from = params.get("started_from")
        started_to = params.get("started_to")
        ordering = params.get("ordering")

        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(description__icontains=search))

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        if started_from:
            queryset = queryset.filter(started_at__gte=started_from)

        if started_to:
            queryset = queryset.filter(started_at__lte=started_to)

        allowed_ordering = {
            "created_at",
            "-created_at",
            "updated_at",
            "-updated_at",
            "started_at",
            "-started_at",
            "title",
            "-title",
            "status",
            "-status",
        }
        if ordering in allowed_ordering:
            queryset = queryset.order_by(ordering)

        if not ordering:
            queryset = queryset.order_by("-created_at")

        return queryset


class ExperimentViewSet(viewsets.ModelViewSet):
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.action in ("partial_update", "update"):
            return ExperimentWriteSerializer
        return ExperimentSerializer

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Experiment.objects.none()

        return (
            Experiment.objects.filter(study__in=Study.objects.filter(visible_study_filter(self.request.user)))
            .select_related("study", "study__department", "study__department__organization")
            .annotate(
                datasets_count=Count("datasets", distinct=True),
                analysis_runs_count=Count("datasets__analysis_runs", distinct=True),
            )
        )

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        write_serializer = self.get_serializer(instance, data=request.data, partial=True)
        write_serializer.is_valid(raise_exception=True)
        instance = write_serializer.save()
        read_serializer = ExperimentSerializer(instance, context=self.get_serializer_context())
        return Response(read_serializer.data)

    def perform_destroy(self, instance):
        instance.status = Experiment.Status.ARCHIVED
        instance.save(update_fields=("status", "updated_at"))

    @extend_schema(request=None, responses={200: ExperimentSerializer})
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        experiment = self.get_object()
        experiment.status = Experiment.Status.ACTIVE
        experiment.save(update_fields=("status", "updated_at"))
        return Response(ExperimentSerializer(experiment, context=self.get_serializer_context()).data)

    @extend_schema(request=None, responses={200: ExperimentSerializer})
    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        experiment = self.get_object()
        experiment.status = Experiment.Status.ARCHIVED
        experiment.save(update_fields=("status", "updated_at"))
        return Response(ExperimentSerializer(experiment, context=self.get_serializer_context()).data)

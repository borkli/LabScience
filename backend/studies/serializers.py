from django.contrib.auth import get_user_model
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from organizations.models import Department
from organizations.serializers import DepartmentSerializer

from .access import is_admin
from .models import Experiment, Study

User = get_user_model()


class UserBriefSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "email", "full_name")

    @extend_schema_field(OpenApiTypes.STR)
    def get_full_name(self, obj) -> str:
        return obj.get_full_name()


class StudySerializer(serializers.ModelSerializer):
    department = DepartmentSerializer(read_only=True)
    created_by = UserBriefSerializer(read_only=True)
    experiments_count = serializers.SerializerMethodField()
    datasets_count = serializers.SerializerMethodField()

    class Meta:
        model = Study
        fields = (
            "id",
            "title",
            "description",
            "status",
            "department",
            "created_by",
            "experiments_count",
            "datasets_count",
            "created_at",
            "updated_at",
        )

    @extend_schema_field(OpenApiTypes.INT)
    def get_experiments_count(self, obj) -> int:
        if hasattr(obj, "experiments_count"):
            return obj.experiments_count
        return obj.experiments.count()

    @extend_schema_field(OpenApiTypes.INT)
    def get_datasets_count(self, obj) -> int:
        if hasattr(obj, "datasets_count"):
            return obj.datasets_count
        return obj.experiments.filter(datasets__isnull=False).count()


class StudyWriteSerializer(serializers.ModelSerializer):
    department_id = serializers.UUIDField(write_only=True, required=False)

    class Meta:
        model = Study
        fields = ("title", "description", "department_id")

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Название исследования обязательно.")
        return value

    def validate_department_id(self, value):
        request = self.context["request"]
        user = request.user

        if not is_admin(user):
            raise serializers.ValidationError("Подразделение задается из профиля пользователя.")

        if not Department.objects.filter(id=value, is_active=True, organization__is_active=True).exists():
            raise serializers.ValidationError("Подразделение не найдено или неактивно.")

        return value

    def create(self, validated_data):
        request = self.context["request"]
        user = request.user
        department_id = validated_data.pop("department_id", None)

        if is_admin(user):
            department = (
                Department.objects.filter(id=department_id, is_active=True, organization__is_active=True).first()
                if department_id
                else user.department
            )
        else:
            department = user.department

        if department is None:
            raise serializers.ValidationError(
                {"department_id": ["Для создания исследования нужно активное подразделение."]}
            )

        return Study.objects.create(
            department=department,
            created_by=user,
            **validated_data,
        )

    def update(self, instance, validated_data):
        validated_data.pop("department_id", None)
        return super().update(instance, validated_data)


class ExperimentSerializer(serializers.ModelSerializer):
    study_id = serializers.UUIDField(source="study.id", read_only=True)
    study_title = serializers.CharField(source="study.title", read_only=True)
    datasets_count = serializers.SerializerMethodField()
    analysis_runs_count = serializers.SerializerMethodField()

    class Meta:
        model = Experiment
        fields = (
            "id",
            "study_id",
            "study_title",
            "title",
            "description",
            "started_at",
            "finished_at",
            "status",
            "datasets_count",
            "analysis_runs_count",
            "created_at",
            "updated_at",
        )

    @extend_schema_field(OpenApiTypes.INT)
    def get_datasets_count(self, obj) -> int:
        if hasattr(obj, "datasets_count"):
            return obj.datasets_count
        return obj.datasets.count()

    @extend_schema_field(OpenApiTypes.INT)
    def get_analysis_runs_count(self, obj) -> int:
        if hasattr(obj, "analysis_runs_count"):
            return obj.analysis_runs_count
        return obj.datasets.filter(analysis_runs__isnull=False).count()


class ExperimentWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Experiment
        fields = ("title", "description", "started_at", "finished_at")

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Название эксперимента обязательно.")
        return value

    def validate(self, attrs):
        started_at = attrs.get("started_at", getattr(self.instance, "started_at", None))
        finished_at = attrs.get("finished_at", getattr(self.instance, "finished_at", None))

        if started_at and finished_at and finished_at < started_at:
            raise serializers.ValidationError({"finished_at": ["Дата завершения не может быть раньше даты начала."]})

        return attrs

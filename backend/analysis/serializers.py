from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from imports.models import Dataset

from .models import AnalysisRun, ComputedResult


class AnalysisDatasetBriefSerializer(serializers.ModelSerializer):
    experiment_id = serializers.UUIDField(source="experiment.id", read_only=True)
    experiment_title = serializers.CharField(source="experiment.title", read_only=True)
    study_id = serializers.UUIDField(source="experiment.study.id", read_only=True)
    study_title = serializers.CharField(source="experiment.study.title", read_only=True)
    source_file_name = serializers.CharField(source="source_file.original_name", read_only=True)
    sheet_name = serializers.SerializerMethodField()

    class Meta:
        model = Dataset
        fields = (
            "id",
            "title",
            "experiment_id",
            "experiment_title",
            "study_id",
            "study_title",
            "source_file_name",
            "sheet_name",
            "status",
        )

    @extend_schema_field(OpenApiTypes.STR)
    def get_sheet_name(self, obj) -> str:
        return obj.mapping_config.get("source", {}).get("sheet_name", "")


class ComputedResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComputedResult
        fields = ("id", "metric_name", "group_name", "result_type", "value", "created_at")


class AnalysisRunSerializer(serializers.ModelSerializer):
    dataset = AnalysisDatasetBriefSerializer(read_only=True)
    computed_results_count = serializers.SerializerMethodField()

    class Meta:
        model = AnalysisRun
        fields = (
            "id",
            "dataset",
            "status",
            "method",
            "parameters",
            "error_message",
            "computed_results_count",
            "created_at",
            "completed_at",
        )

    @extend_schema_field(OpenApiTypes.INT)
    def get_computed_results_count(self, obj) -> int:
        if hasattr(obj, "computed_results_count"):
            return obj.computed_results_count
        return obj.computed_results.count()


class AnalysisRunDetailSerializer(AnalysisRunSerializer):
    computed_results = ComputedResultSerializer(many=True, read_only=True)

    class Meta(AnalysisRunSerializer.Meta):
        fields = AnalysisRunSerializer.Meta.fields + ("computed_results",)


class AnalysisRunCreateSerializer(serializers.Serializer):
    method = serializers.ChoiceField(choices=("descriptive",), default="descriptive")

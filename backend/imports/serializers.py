from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from studies.access import visible_study_filter
from studies.models import Study

from .models import Dataset, DatasetTemplate, SourceFile
from .services import DatasetNormalizationPreviewService, DatasetSheetPreviewService, SourceFileUploadService


class SourceFileSerializer(serializers.ModelSerializer):
    experiment_id = serializers.UUIDField(source="experiment.id", read_only=True)

    class Meta:
        model = SourceFile
        fields = (
            "id",
            "experiment_id",
            "original_name",
            "file_type",
            "size_bytes",
            "checksum",
            "parse_status",
            "preview_metadata",
            "created_at",
        )


class SourceFileUploadSerializer(serializers.Serializer):
    file = serializers.FileField()

    def create(self, validated_data):
        upload_service = SourceFileUploadService(
            uploaded_file=validated_data["file"],
            experiment=validated_data["experiment"],
            uploaded_by=validated_data["uploaded_by"],
        )
        return upload_service.create()

    @extend_schema_field(SourceFileSerializer)
    def to_representation(self, instance):
        return SourceFileSerializer(instance, context=self.context).data


class DatasetSerializer(serializers.ModelSerializer):
    experiment_id = serializers.UUIDField(source="experiment.id", read_only=True)
    experiment_title = serializers.CharField(source="experiment.title", read_only=True)
    study_id = serializers.UUIDField(source="experiment.study.id", read_only=True)
    study_title = serializers.CharField(source="experiment.study.title", read_only=True)
    source_file_id = serializers.UUIDField(source="source_file.id", read_only=True)
    source_file_name = serializers.CharField(source="source_file.original_name", read_only=True)
    template_id = serializers.UUIDField(source="template.id", read_only=True, allow_null=True)
    template_title = serializers.CharField(source="template.title", read_only=True, allow_null=True)
    sheet_name = serializers.SerializerMethodField()

    class Meta:
        model = Dataset
        fields = (
            "id",
            "experiment_id",
            "experiment_title",
            "study_id",
            "study_title",
            "source_file_id",
            "source_file_name",
            "template_id",
            "template_title",
            "title",
            "status",
            "sheet_name",
            "mapping_config",
            "normalized_payload",
            "created_at",
            "updated_at",
        )

    def get_sheet_name(self, obj) -> str:
        return obj.mapping_config.get("source", {}).get("sheet_name", "")


class DatasetCreateSerializer(serializers.Serializer):
    source_file_id = serializers.UUIDField()
    sheet_name = serializers.CharField(max_length=255)
    title = serializers.CharField(max_length=255, required=False, allow_blank=True)
    template_id = serializers.UUIDField(required=False)

    def validate(self, attrs):
        experiment = self.context["experiment"]
        source_file = (
            SourceFile.objects.filter(id=attrs["source_file_id"], experiment=experiment, deleted_at__isnull=True)
            .select_related("experiment")
            .first()
        )
        if source_file is None:
            raise serializers.ValidationError({"source_file_id": ["Файл не найден в выбранном эксперименте."]})

        available_sheets = [sheet["name"] for sheet in source_file.preview_metadata.get("sheets", [])]
        if attrs["sheet_name"] not in available_sheets:
            raise serializers.ValidationError({"sheet_name": ["Лист не найден в предпросмотре книги Excel."]})

        template = None
        template_id = attrs.get("template_id")
        if template_id:
            template = (
                DatasetTemplate.objects.filter(
                    id=template_id,
                    study=experiment.study,
                    archived_at__isnull=True,
                )
                .select_related("study")
                .first()
            )
            if template is None:
                raise serializers.ValidationError({"template_id": ["Шаблон не найден в выбранном исследовании."]})

        attrs["source_file"] = source_file
        attrs["template"] = template
        return attrs

    def create(self, validated_data):
        experiment = self.context["experiment"]
        source_file = validated_data["source_file"]
        sheet_name = validated_data["sheet_name"]
        template = validated_data.get("template")
        title = validated_data.get("title", "").strip() or f"{experiment.title} - {sheet_name}"
        mapping_config = (
            {
                **template.mapping_config,
                "source": {
                    **template.mapping_config.get("source", {}),
                    "sheet_name": sheet_name,
                },
            }
            if template
            else {
                "source": {
                    "sheet_name": sheet_name,
                },
                "header_row_index": 1,
                "columns": [],
            }
        )
        return Dataset.objects.create(
            experiment=experiment,
            source_file=source_file,
            template=template,
            title=title,
            mapping_config=mapping_config,
        )


class DatasetMappingPreviewSerializer(serializers.Serializer):
    dataset = DatasetSerializer()
    rows = serializers.ListField(child=serializers.DictField())
    column_count = serializers.IntegerField()
    suggested_header_row = serializers.IntegerField()


class DatasetNormalizationColumnSerializer(serializers.Serializer):
    column_index = serializers.IntegerField(min_value=0)
    label = serializers.CharField(max_length=255)
    role = serializers.ChoiceField(choices=("ignore", "context_field", "metric"))
    field_name = serializers.CharField(max_length=255, required=False, allow_blank=True)


class DatasetNormalizationRuleSerializer(serializers.Serializer):
    type = serializers.ChoiceField(
        choices=("context_row", "data_row", "ignore_row", "summary_row", "ignore_section", "ignore_tail")
    )
    source_column_index = serializers.IntegerField(min_value=0, required=False)
    field_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    match_kind = serializers.ChoiceField(choices=("regex", "contains", "equals", "empty", "non_empty"), required=False)
    pattern = serializers.CharField(max_length=255, required=False, allow_blank=True)
    include_in_grouping = serializers.BooleanField(required=False)


class DatasetNormalizationProfileSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(choices=("flat", "contextual"))
    column_roles = DatasetNormalizationColumnSerializer(many=True, required=False)
    row_rules = DatasetNormalizationRuleSerializer(many=True, required=False)
    context_fields = serializers.ListField(child=serializers.CharField(max_length=255), required=False)
    field_labels = serializers.DictField(child=serializers.CharField(max_length=255), required=False)


class DatasetNormalizedPreviewRecordSerializer(serializers.Serializer):
    source_row_index = serializers.IntegerField()
    context = serializers.DictField()
    metrics = serializers.DictField()


class DatasetNormalizationPreviewSerializer(serializers.Serializer):
    dataset = DatasetSerializer()
    normalization = DatasetNormalizationProfileSerializer()
    record_count = serializers.IntegerField()
    records = DatasetNormalizedPreviewRecordSerializer(many=True)
    issues = serializers.ListField(child=serializers.CharField())


class DatasetNormalizationPreviewRequestSerializer(serializers.Serializer):
    header_row_index = serializers.IntegerField(min_value=1)
    columns = serializers.ListField(child=serializers.DictField())
    normalization = DatasetNormalizationProfileSerializer(required=False)
    analysis_settings = serializers.DictField(required=False)


class DatasetMappingUpdateSerializer(serializers.Serializer):
    header_row_index = serializers.IntegerField(min_value=1)
    columns = serializers.ListField(child=serializers.DictField())
    normalization = DatasetNormalizationProfileSerializer(required=False)
    analysis_settings = serializers.DictField(required=False)

    def validate_columns(self, value):
        allowed_roles = {"ignore", "group", "value"}
        column_indexes = set()
        value_count = 0

        for item in value:
            role = item.get("role")
            column_index = item.get("column_index")
            if role not in allowed_roles:
                raise serializers.ValidationError("Указана неподдерживаемая роль колонки.")
            if not isinstance(column_index, int) or column_index < 0:
                raise serializers.ValidationError("Номер колонки должен быть неотрицательным числом.")
            if column_index in column_indexes:
                raise serializers.ValidationError("Одна и та же колонка указана несколько раз.")
            column_indexes.add(column_index)
            if role == "value":
                value_count += 1

        if value_count == 0:
            raise serializers.ValidationError("Нужно выбрать хотя бы одну колонку с показателями.")
        return value

    def validate(self, attrs):
        preview_data = DatasetSheetPreviewService(self.instance).build_preview()
        max_row_index = len(preview_data["rows"])
        if attrs["header_row_index"] > max_row_index:
            raise serializers.ValidationError({"header_row_index": ["Строка заголовка выходит за пределы предпросмотра."]})
        return attrs

    def update(self, instance, validated_data):
        mapping_config = dict(instance.mapping_config)
        mapping_config["header_row_index"] = validated_data["header_row_index"]
        mapping_config["columns"] = validated_data["columns"]
        normalization = validated_data.get("normalization")
        if normalization:
            mapping_config["normalization"] = normalization
        elif "normalization" not in mapping_config:
            mapping_config["normalization"] = DatasetNormalizationPreviewService(instance)._derive_normalization_profile()
        analysis_settings = validated_data.get("analysis_settings")
        if analysis_settings:
            mapping_config["analysis_settings"] = analysis_settings
        instance.mapping_config = mapping_config
        update_fields = ["mapping_config", "updated_at"]
        if instance.status == Dataset.Status.VALIDATED:
            instance.status = Dataset.Status.DRAFT
            instance.normalized_payload = {}
            update_fields.extend(["status", "normalized_payload"])
        instance.save(update_fields=update_fields)
        return instance


class DatasetNormalizationPreviewBuildSerializer(DatasetNormalizationPreviewRequestSerializer):
    def validate(self, attrs):
        preview_data = DatasetSheetPreviewService(self.instance).build_preview()
        max_row_index = len(preview_data["rows"])
        if attrs["header_row_index"] > max_row_index:
            raise serializers.ValidationError({"header_row_index": ["Строка заголовка выходит за пределы предпросмотра."]})
        return attrs


class DatasetTemplateSerializer(serializers.ModelSerializer):
    study_id = serializers.UUIDField(source="study.id", read_only=True)
    study_title = serializers.CharField(source="study.title", read_only=True)
    datasets_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = DatasetTemplate
        fields = (
            "id",
            "study_id",
            "study_title",
            "title",
            "description",
            "source_sheet_name",
            "mapping_config",
            "datasets_count",
            "created_at",
            "updated_at",
        )


class DatasetTemplateCreateSerializer(serializers.Serializer):
    study_id = serializers.UUIDField()
    title = serializers.CharField(max_length=255)
    description = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        request = self.context["request"]
        study = (
            Study.objects.filter(visible_study_filter(request.user))
            .select_related("department")
            .filter(id=attrs["study_id"])
            .first()
        )
        if study is None:
            raise serializers.ValidationError({"study_id": ["Исследование не найдено."]})
        attrs["study"] = study
        return attrs

    def create(self, validated_data):
        return DatasetTemplate.objects.create(
            study=validated_data["study"],
            created_by=self.context["request"].user,
            title=validated_data["title"].strip(),
            description=validated_data.get("description", "").strip(),
            source_sheet_name="",
            mapping_config={},
        )


class DatasetTemplateUpdateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255, required=False)
    description = serializers.CharField(required=False, allow_blank=True)

    def update(self, instance, validated_data):
        if "title" in validated_data:
            instance.title = validated_data["title"].strip()
        if "description" in validated_data:
            instance.description = validated_data["description"].strip()
        instance.save(update_fields=["title", "description", "updated_at"])
        return instance


class DatasetTemplateSaveSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255, required=False, allow_blank=True)
    description = serializers.CharField(required=False, allow_blank=True)
    template_id = serializers.UUIDField(required=False)


class DatasetApplyTemplateSerializer(serializers.Serializer):
    template_id = serializers.UUIDField()

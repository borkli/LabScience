import uuid

from django.conf import settings
from django.db import models


class SourceFile(models.Model):
    class FileType(models.TextChoices):
        XLSX = "xlsx", "XLSX"
        CSV = "csv", "CSV"

    class ParseStatus(models.TextChoices):
        UPLOADED = "uploaded", "Загружен"
        PARSED = "parsed", "Прочитан"
        FAILED = "failed", "Ошибка"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment = models.ForeignKey(
        "studies.Experiment",
        on_delete=models.CASCADE,
        related_name="source_files",
        null=True,
        blank=True,
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="uploaded_files",
    )
    file = models.FileField(upload_to="source-files/%Y/%m/")
    original_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=16, choices=FileType.choices)
    size_bytes = models.PositiveBigIntegerField()
    checksum = models.CharField(max_length=128, blank=True)
    parse_status = models.CharField(
        max_length=32,
        choices=ParseStatus.choices,
        default=ParseStatus.UPLOADED,
    )
    preview_metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return self.original_name


class Dataset(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Черновик"
        VALIDATED = "validated", "Проверен"
        FAILED = "failed", "Ошибка"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment = models.ForeignKey(
        "studies.Experiment",
        on_delete=models.CASCADE,
        related_name="datasets",
    )
    source_file = models.ForeignKey(
        SourceFile,
        on_delete=models.PROTECT,
        related_name="datasets",
        null=True,
        blank=True,
    )
    template = models.ForeignKey(
        "imports.DatasetTemplate",
        on_delete=models.SET_NULL,
        related_name="datasets",
        null=True,
        blank=True,
    )
    title = models.CharField(max_length=255)
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.DRAFT)
    mapping_config = models.JSONField(default=dict, blank=True)
    normalized_payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return self.title


class DatasetTemplate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    study = models.ForeignKey(
        "studies.Study",
        on_delete=models.CASCADE,
        related_name="dataset_templates",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_dataset_templates",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    source_sheet_name = models.CharField(max_length=255, blank=True)
    mapping_config = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    archived_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-updated_at", "-created_at")

    def __str__(self) -> str:
        return self.title

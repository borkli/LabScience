import uuid

from django.conf import settings
from django.db import models


class AnalysisRun(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Ожидает"
        COMPLETED = "completed", "Выполнен"
        FAILED = "failed", "Ошибка"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dataset = models.ForeignKey(
        "imports.Dataset",
        on_delete=models.CASCADE,
        related_name="analysis_runs",
    )
    started_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="analysis_runs",
    )
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.PENDING)
    method = models.CharField(max_length=128, default="descriptive")
    parameters = models.JSONField(default=dict, blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"{self.dataset} / {self.method}"


class ComputedResult(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    analysis_run = models.ForeignKey(
        AnalysisRun,
        on_delete=models.CASCADE,
        related_name="computed_results",
    )
    metric_name = models.CharField(max_length=255)
    group_name = models.CharField(max_length=255, blank=True)
    result_type = models.CharField(max_length=64, default="descriptive")
    value = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("metric_name", "group_name", "result_type")

    def __str__(self) -> str:
        return f"{self.metric_name}: {self.result_type}"

# Create your models here.

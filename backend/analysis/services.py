from __future__ import annotations

from dataclasses import dataclass
from math import sqrt
from statistics import mean, median, stdev
from typing import Any

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from scipy.stats import t

from imports.models import Dataset

from .models import AnalysisRun, ComputedResult


def _humanize_field_name(field_name: str) -> str:
    mapping = {
        "time_point": "Группа 1",
        "level_1": "Группа 1",
        "replicate": "Группа 2",
        "level_2": "Группа 2",
        "condition": "Значение строки",
    }
    if field_name in mapping:
        return mapping[field_name]
    normalized = field_name.replace("_", " ").strip()
    if not normalized:
        return "Поле"
    return normalized[:1].upper() + normalized[1:]


@dataclass(slots=True)
class DescriptiveStatisticsAnalysisService:
    """
    Build and persist descriptive statistics for a confirmed table.
    """

    dataset: Dataset
    started_by: Any

    def run(self) -> AnalysisRun:
        self._validate_dataset()
        with transaction.atomic():
            analysis_run = AnalysisRun.objects.create(
                dataset=self.dataset,
                started_by=self.started_by,
                method="descriptive",
                parameters={"source": "normalized_payload", "grouping": "context_without_repeat"},
            )
            results = self._build_results(analysis_run)
            ComputedResult.objects.bulk_create(results)
            analysis_run.status = AnalysisRun.Status.COMPLETED
            analysis_run.completed_at = timezone.now()
            analysis_run.save(update_fields=["status", "completed_at"])
        return analysis_run

    def _validate_dataset(self) -> None:
        if self.dataset.status != Dataset.Status.VALIDATED:
            raise serializers.ValidationError({"detail": ["Сначала подтвердите таблицу перед запуском расчета."]})
        normalized_payload = self.dataset.normalized_payload or {}
        if not normalized_payload.get("records"):
            raise serializers.ValidationError({"detail": ["В таблице нет подтвержденных данных для расчета."]})

    def _build_results(self, analysis_run: AnalysisRun) -> list[ComputedResult]:
        records = self.dataset.normalized_payload.get("records", [])
        grouped_values: dict[tuple[str, str], list[float]] = {}
        grouped_contexts: dict[tuple[str, str], dict[str, Any]] = {}

        for record in records:
            context = dict(record.get("context") or {})
            group_context = self._build_group_context(context)
            group_name = self._build_group_name(group_context)
            metrics = record.get("metrics") or {}
            for metric_name, raw_value in metrics.items():
                numeric_value = self._to_float(raw_value)
                if numeric_value is None:
                    continue
                key = (metric_name, group_name)
                grouped_values.setdefault(key, []).append(numeric_value)
                grouped_contexts[key] = group_context

        return [
            ComputedResult(
                analysis_run=analysis_run,
                metric_name=metric_name,
                group_name=group_name,
                result_type="descriptive",
                value=self._build_descriptive_payload(values, grouped_contexts[(metric_name, group_name)]),
            )
            for (metric_name, group_name), values in grouped_values.items()
        ]

    def _build_group_context(self, context: dict[str, Any]) -> dict[str, Any]:
        grouped_context: dict[str, Any] = {}
        included_fields = self._get_included_group_fields()
        excluded_fields = self._get_excluded_group_fields()

        for field_name in included_fields:
            value = context.get(field_name)
            if value not in ("", None):
                grouped_context[field_name] = value

        for key, value in context.items():
            if key in grouped_context or key in excluded_fields:
                continue
            if value in ("", None):
                continue
            grouped_context[key] = value

        return grouped_context

    def _build_group_name(self, context: dict[str, Any]) -> str:
        if not context:
            return "Все наблюдения"
        return "; ".join(f"{self._get_field_label(key)}: {value}" for key, value in context.items())

    def _build_descriptive_payload(self, values: list[float], group_context: dict[str, Any]) -> dict[str, Any]:
        count = len(values)
        average = mean(values)
        standard_deviation = stdev(values) if count > 1 else None
        standard_error = (standard_deviation / sqrt(count)) if standard_deviation is not None else None
        confidence_interval = self._build_confidence_interval(
            average=average,
            standard_error=standard_error,
            count=count,
        )
        return {
            "context": group_context,
            "context_labels": {key: self._get_field_label(key) for key in group_context},
            "group_order": list(group_context.keys()),
            "n": count,
            "mean": average,
            "sd": standard_deviation,
            "sem": standard_error,
            "min": min(values),
            "max": max(values),
            "median": median(values),
            "confidence_interval": confidence_interval,
        }

    def _build_confidence_interval(
        self,
        *,
        average: float,
        standard_error: float | None,
        count: int,
    ) -> dict[str, float] | None:
        if standard_error is None or count <= 1:
            return None
        margin = t.ppf(0.975, df=count - 1) * standard_error
        return {
            "level": 0.95,
            "low": average - margin,
            "high": average + margin,
        }

    def _to_float(self, value: Any) -> float | None:
        if isinstance(value, bool):
            return None
        if isinstance(value, (int, float)):
            return float(value)
        try:
            return float(str(value).strip().replace(",", "."))
        except (TypeError, ValueError):
            return None

    def _get_field_label(self, field_name: str) -> str:
        normalization = self.dataset.mapping_config.get("normalization") or {}
        field_labels = normalization.get("field_labels") or {}
        explicit_label = field_labels.get(field_name)
        if isinstance(explicit_label, str) and explicit_label.strip():
            return explicit_label.strip()
        return _humanize_field_name(field_name)

    def _get_included_group_fields(self) -> list[str]:
        normalization = self.dataset.mapping_config.get("normalization") or {}
        row_rules = normalization.get("row_rules") or []
        included_fields: list[str] = []

        for index, rule in enumerate(row_rules):
            field_name = rule.get("field_name")
            if not isinstance(field_name, str) or not field_name.strip():
                continue
            if rule.get("type") == "context_row":
                include_in_grouping = rule.get("include_in_grouping")
                if isinstance(include_in_grouping, bool):
                    if include_in_grouping:
                        included_fields.append(field_name)
                elif index == 0:
                    included_fields.append(field_name)
            elif rule.get("type") == "data_row":
                included_fields.append(field_name)

        return included_fields

    def _get_excluded_group_fields(self) -> set[str]:
        normalization = self.dataset.mapping_config.get("normalization") or {}
        row_rules = normalization.get("row_rules") or []
        excluded_fields: set[str] = set()

        if not row_rules:
            return {"replicate", "level_2"}

        for index, rule in enumerate(row_rules):
            field_name = rule.get("field_name")
            if not isinstance(field_name, str) or not field_name.strip():
                continue
            if rule.get("type") != "context_row":
                continue
            include_in_grouping = rule.get("include_in_grouping")
            if isinstance(include_in_grouping, bool):
                if not include_in_grouping:
                    excluded_fields.add(field_name)
            elif index > 0:
                excluded_fields.add(field_name)

        return excluded_fields

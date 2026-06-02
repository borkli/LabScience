from __future__ import annotations

from dataclasses import dataclass
from hashlib import sha256
from os.path import splitext
import re
from typing import Any

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile
from django.utils.text import slugify
from django.utils import timezone
from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from rest_framework import serializers

from accounts.models import User
from studies.models import Experiment

from .models import Dataset, DatasetTemplate, SourceFile


@dataclass(slots=True)
class SourceFileUploadService:
    """
    Validate an uploaded Excel file, extract workbook metadata, and persist a source file record.
    """

    uploaded_file: UploadedFile
    experiment: Experiment
    uploaded_by: User

    def create(self) -> SourceFile:
        self._validate_extension()
        self._validate_size()
        preview_metadata = self._build_preview_metadata()
        checksum = self._build_checksum()
        self.uploaded_file.seek(0)
        return SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.uploaded_by,
            file=self.uploaded_file,
            original_name=self.uploaded_file.name,
            file_type=SourceFile.FileType.XLSX,
            size_bytes=self.uploaded_file.size,
            checksum=checksum,
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata=preview_metadata,
        )

    def _validate_extension(self) -> None:
        _, extension = splitext(self.uploaded_file.name.lower())
        if extension != ".xlsx":
            raise serializers.ValidationError(
                {"file": ["На текущем этапе поддерживаются только файлы .xlsx."]}
            )

    def _validate_size(self) -> None:
        max_upload_size = settings.IMPORT_MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if self.uploaded_file.size > max_upload_size:
            raise serializers.ValidationError(
                {"file": [f"Размер файла превышает лимит {settings.IMPORT_MAX_UPLOAD_SIZE_MB} МБ."]}
            )

    def _build_preview_metadata(self) -> dict:
        try:
            self.uploaded_file.seek(0)
            workbook = load_workbook(self.uploaded_file, read_only=True, data_only=True)
        except (InvalidFileException, OSError, ValueError, KeyError, EOFError, RuntimeError) as exc:
            raise serializers.ValidationError({"file": ["Не удалось прочитать загруженную книгу Excel."]}) from exc

        try:
            sheets = [
                {
                    "name": worksheet.title,
                    "max_row": worksheet.max_row or 0,
                    "max_column": worksheet.max_column or 0,
                }
                for worksheet in workbook.worksheets
            ]
        finally:
            workbook.close()
            self.uploaded_file.seek(0)

        return {
            "sheet_count": len(sheets),
            "sheets": sheets,
        }

    def _build_checksum(self) -> str:
        digest = sha256()
        self.uploaded_file.seek(0)
        for chunk in self.uploaded_file.chunks():
            digest.update(chunk)
        self.uploaded_file.seek(0)
        return digest.hexdigest()


@dataclass(slots=True)
class SourceFileArchiveService:
    """
    Mark a source file as deleted without removing the stored binary or linked datasets.
    """

    source_file: SourceFile

    def archive(self) -> SourceFile:
        self.source_file.deleted_at = timezone.now()
        self.source_file.save(update_fields=["deleted_at"])
        return self.source_file


@dataclass(slots=True)
class DatasetTemplateArchiveService:
    """
    Archive a reusable table template without removing linked historical datasets.
    """

    template: DatasetTemplate

    def archive(self) -> DatasetTemplate:
        self.template.archived_at = timezone.now()
        self.template.save(update_fields=["archived_at", "updated_at"])
        return self.template


@dataclass(slots=True)
class DatasetSheetPreviewService:
    """
    Load workbook rows for the dataset-selected sheet and return a compact preview for mapping.
    """

    dataset: Dataset
    max_preview_rows: int = 15
    max_preview_columns: int = 24
    mapping_config: dict[str, Any] | None = None

    def build_preview(self) -> dict:
        source_file = self.dataset.source_file
        if source_file is None:
            raise serializers.ValidationError("Таблица не связана с исходным файлом.")

        mapping_config = self.mapping_config or self.dataset.mapping_config
        sheet_name = mapping_config.get("source", {}).get("sheet_name")
        if not sheet_name:
            raise serializers.ValidationError("Для таблицы не выбран лист.")

        source_file.file.open("rb")
        workbook = None
        try:
            workbook = load_workbook(source_file.file, read_only=True, data_only=True)
            if sheet_name not in workbook.sheetnames:
                raise serializers.ValidationError("Выбранный лист не найден в книге Excel.")
            worksheet = workbook[sheet_name]
            rows = []
            column_count = 0
            for row_index, row in enumerate(
                worksheet.iter_rows(max_row=self.max_preview_rows, max_col=self.max_preview_columns),
                start=1,
            ):
                values = [self._format_cell_value(cell) for cell in row]
                while values and values[-1] == "":
                    values.pop()
                column_count = max(column_count, len(values))
                rows.append(
                    {
                        "row_index": row_index,
                        "values": values,
                    }
                )
        except (InvalidFileException, OSError, ValueError, KeyError, EOFError, RuntimeError) as exc:
            raise serializers.ValidationError("Не удалось построить предпросмотр книги Excel.") from exc
        finally:
            if workbook is not None:
                workbook.close()
            source_file.file.close()

        return {
            "rows": rows,
            "column_count": column_count,
            "suggested_header_row": mapping_config.get("header_row_index", 1),
        }

    def _format_cell_value(self, cell: Any) -> str:
        value = cell.value
        if value is None:
            return ""

        number_format = str(getattr(cell, "number_format", "") or "")
        if isinstance(value, (int, float)):
            if "%" in number_format:
                return self._format_percentage_value(float(value), number_format)
            if isinstance(value, float) and value.is_integer():
                return str(int(value))

        return str(value)

    def _format_percentage_value(self, value: float, number_format: str) -> str:
        if "." not in number_format:
            return f"{round(value * 100)}%"

        decimals_part = number_format.split(".", 1)[1].split("%", 1)[0]
        max_decimals = len(decimals_part)
        min_decimals = decimals_part.count("0")
        rendered = f"{value * 100:.{max_decimals}f}"
        if max_decimals > min_decimals:
            integer_part, _, decimal_part = rendered.partition(".")
            decimal_part = decimal_part.rstrip("0")
            if len(decimal_part) < min_decimals:
                decimal_part = decimal_part.ljust(min_decimals, "0")
            rendered = integer_part if not decimal_part else f"{integer_part}.{decimal_part}"
        return f"{rendered}%"


@dataclass(slots=True)
class DatasetNormalizationPreviewService:
    """
    Build a normalized preview from the dataset mapping configuration without persisting the final payload.
    """

    dataset: Dataset
    max_preview_rows: int = 50
    max_preview_columns: int = 32
    mapping_config: dict[str, Any] | None = None

    def build_preview(self) -> dict[str, Any]:
        sheet_preview = DatasetSheetPreviewService(
            dataset=self.dataset,
            max_preview_rows=self.max_preview_rows,
            max_preview_columns=self.max_preview_columns,
            mapping_config=self.mapping_config,
        ).build_preview()
        normalization = self._resolve_normalization_profile()
        issues: list[str] = []

        if normalization.get("mode") == "contextual":
            records = self._build_contextual_records(
                sheet_preview=sheet_preview,
                normalization=normalization,
                issues=issues,
            )
        else:
            records = self._build_flat_records(sheet_preview=sheet_preview, normalization=normalization, issues=issues)

        return {
            "dataset": self.dataset,
            "normalization": normalization,
            "record_count": len(records),
            "records": records,
            "issues": issues,
        }

    def _resolve_normalization_profile(self) -> dict[str, Any]:
        mapping_config = self.mapping_config or self.dataset.mapping_config
        normalization = mapping_config.get("normalization")
        if isinstance(normalization, dict) and normalization:
            return normalization
        return self._derive_normalization_profile()

    def _derive_normalization_profile(self) -> dict[str, Any]:
        column_roles = []
        for column in self.dataset.mapping_config.get("columns", []):
            role = column.get("role")
            label = str(column.get("label") or f"column_{column.get('column_index', 0) + 1}")
            field_name = self._build_field_name(label=label, index=column.get("column_index", 0))
            if role == "group":
                normalized_role = "context_field"
            elif role == "value":
                normalized_role = "metric"
            else:
                normalized_role = "ignore"
            column_roles.append(
                {
                    "column_index": column.get("column_index", 0),
                    "label": label,
                    "role": normalized_role,
                    "field_name": field_name,
                }
            )

        return {
            "mode": "flat",
            "column_roles": column_roles,
            "row_rules": [],
            "context_fields": [],
            "field_labels": {
                item["field_name"]: item["label"]
                for item in column_roles
                if item.get("role") != "ignore" and item.get("field_name")
            },
        }

    def _build_flat_records(
        self,
        *,
        sheet_preview: dict[str, Any],
        normalization: dict[str, Any],
        issues: list[str],
    ) -> list[dict[str, Any]]:
        mapping_config = self.mapping_config or self.dataset.mapping_config
        header_row_index = int(mapping_config.get("header_row_index", 1))
        column_roles = normalization.get("column_roles", [])
        metric_roles = [item for item in column_roles if item.get("role") == "metric"]
        context_roles = [item for item in column_roles if item.get("role") == "context_field"]

        if not metric_roles:
            issues.append("Для нормализованного предпросмотра не выбраны колонки с показателями.")
            return []

        records: list[dict[str, Any]] = []
        for row in sheet_preview["rows"]:
            row_index = row["row_index"]
            if row_index <= header_row_index:
                continue

            values = row["values"]
            if all(value == "" for value in values):
                continue

            context: dict[str, Any] = {}
            metrics: dict[str, Any] = {}

            for role in context_roles:
                value = self._get_row_value(values=values, column_index=role.get("column_index", 0))
                if value == "":
                    continue
                context[str(role.get("field_name") or role.get("label") or "context")] = value

            for role in metric_roles:
                value = self._get_row_value(values=values, column_index=role.get("column_index", 0))
                if value == "":
                    continue
                metrics[str(role.get("field_name") or role.get("label") or "metric")] = self._coerce_metric_value(value)

            if not context and not metrics:
                continue

            records.append(
                {
                    "source_row_index": row_index,
                    "context": context,
                    "metrics": metrics,
                }
            )

        return records

    def _build_contextual_records(
        self,
        *,
        sheet_preview: dict[str, Any],
        normalization: dict[str, Any],
        issues: list[str],
    ) -> list[dict[str, Any]]:
        mapping_config = self.mapping_config or self.dataset.mapping_config
        header_row_index = int(mapping_config.get("header_row_index", 1))
        column_roles = normalization.get("column_roles", [])
        row_rules = normalization.get("row_rules", [])
        metric_roles = [item for item in column_roles if item.get("role") == "metric"]
        context_roles = [item for item in column_roles if item.get("role") == "context_field"]

        if not metric_roles:
            issues.append("Для нормализованного предпросмотра не выбраны колонки с показателями.")
            return []
        if not row_rules:
            issues.append("Для контекстной структуры не добавлены маркеры.")
            return []

        active_context: dict[str, Any] = {}
        records: list[dict[str, Any]] = []
        ignore_until_blank = False
        ignore_until_end = False

        for row in sheet_preview["rows"]:
            row_index = row["row_index"]
            if row_index <= header_row_index:
                continue

            values = row["values"]
            if ignore_until_end:
                continue
            if all(value == "" for value in values):
                ignore_until_blank = False
                continue

            if ignore_until_blank:
                continue

            matched_context_rule = False
            should_ignore = False
            data_row_payload: dict[str, Any] | None = None

            for rule in row_rules:
                source_column_index = int(rule.get("source_column_index", 0))
                source_value = self._get_row_value(values=values, column_index=source_column_index)
                if not self._matches_rule(value=source_value, rule=rule):
                    continue

                rule_type = str(rule.get("type"))
                if rule_type == "ignore_tail":
                    should_ignore = True
                    ignore_until_end = True
                    break
                if rule_type == "ignore_section":
                    should_ignore = True
                    ignore_until_blank = True
                    break
                if rule_type == "ignore_row" or rule_type == "summary_row":
                    should_ignore = True
                    break
                if rule_type == "context_row":
                    field_name = str(rule.get("field_name") or f"context_{source_column_index + 1}")
                    active_context[field_name] = source_value
                    matched_context_rule = True
                if rule_type == "data_row" and data_row_payload is None:
                    data_row_payload = {
                        "field_name": str(rule.get("field_name") or f"column_{source_column_index + 1}"),
                        "value": source_value,
                    }

            if should_ignore or matched_context_rule:
                continue

            if data_row_payload is None:
                continue

            context = dict(active_context)
            if data_row_payload["value"] != "":
                context[data_row_payload["field_name"]] = data_row_payload["value"]

            for role in context_roles:
                value = self._get_row_value(values=values, column_index=role.get("column_index", 0))
                if value == "":
                    continue
                context[str(role.get("field_name") or role.get("label") or "context")] = value

            metrics: dict[str, Any] = {}
            for role in metric_roles:
                value = self._get_row_value(values=values, column_index=role.get("column_index", 0))
                if value == "":
                    continue
                metrics[str(role.get("field_name") or role.get("label") or "metric")] = self._coerce_metric_value(value)

            if not metrics:
                continue

            records.append(
                {
                    "source_row_index": row_index,
                    "context": context,
                    "metrics": metrics,
                }
            )

        if not records:
            issues.append("По текущим правилам контекстной нормализации не удалось сформировать записи.")
        return records

    def _get_row_value(self, *, values: list[str], column_index: int) -> str:
        if column_index >= len(values):
            return ""
        value = str(values[column_index]).replace("\xa0", " ").strip()
        return re.sub(r"\s+", " ", value)

    def _coerce_metric_value(self, value: str) -> Any:
        try:
            normalized_value = str(value).replace("%", "").strip()
            numeric = float(normalized_value)
        except (TypeError, ValueError):
            return value

        if numeric.is_integer():
            return int(numeric)
        return numeric

    def _build_field_name(self, *, label: str, index: int) -> str:
        normalized = slugify(label.replace("%", " percent "), allow_unicode=False).replace("-", "_")
        return normalized or f"column_{index + 1}"

    def _matches_rule(self, *, value: str, rule: dict[str, Any]) -> bool:
        match_kind = str(rule.get("match_kind") or "non_empty")
        pattern = str(rule.get("pattern") or "")

        if match_kind == "empty":
            return value == ""
        if match_kind == "non_empty":
            return value != ""
        if value == "":
            return False
        if match_kind == "contains":
            return pattern.lower() in value.lower()
        if match_kind == "equals":
            return value.strip().lower() == pattern.strip().lower()
        if match_kind == "regex":
            try:
                return re.search(pattern, value, flags=re.IGNORECASE) is not None
            except re.error:
                return False
        return False


@dataclass(slots=True)
class DatasetNormalizationConfirmService:
    """
    Validate the normalized preview and persist the confirmed normalized payload for a dataset.
    """

    dataset: Dataset

    def confirm(self) -> Dataset:
        preview = DatasetNormalizationPreviewService(dataset=self.dataset).build_preview()
        if preview["issues"]:
            raise serializers.ValidationError(
                {"detail": ["Исправьте замечания нормализации перед подтверждением датасета."]}
            )
        if preview["record_count"] == 0:
            raise serializers.ValidationError(
                {"detail": ["Невозможно подтвердить датасет без нормализованных записей."]}
            )

        self.dataset.normalized_payload = {
            "normalization": preview["normalization"],
            "record_count": preview["record_count"],
            "records": preview["records"],
            "confirmed_at": timezone.now().isoformat(),
        }
        self.dataset.status = Dataset.Status.VALIDATED
        self.dataset.save(update_fields=["normalized_payload", "status", "updated_at"])
        experiment = self.dataset.experiment
        if experiment.status == Experiment.Status.DRAFT:
            experiment.status = Experiment.Status.ACTIVE
            experiment.save(update_fields=["status", "updated_at"])
        return self.dataset


@dataclass(slots=True)
class DatasetTemplateSaveService:
    """
    Create or update a reusable template from the current dataset mapping and link it back to the dataset.
    """

    dataset: Dataset
    created_by: User
    title: str | None = None
    description: str = ""
    template: DatasetTemplate | None = None

    def save(self) -> DatasetTemplate:
        mapping_config = dict(self.dataset.mapping_config or {})
        source_sheet_name = str(mapping_config.get("source", {}).get("sheet_name") or "")

        if self.template is None:
            template = DatasetTemplate.objects.create(
                study=self.dataset.experiment.study,
                created_by=self.created_by,
                title=(self.title or self.dataset.title).strip(),
                description=self.description.strip(),
                source_sheet_name=source_sheet_name,
                mapping_config=mapping_config,
            )
        else:
            template = self.template
            if self.title is not None and self.title.strip():
                template.title = self.title.strip()
            if self.description:
                template.description = self.description.strip()
            template.source_sheet_name = source_sheet_name
            template.mapping_config = mapping_config
            template.save(update_fields=["title", "description", "source_sheet_name", "mapping_config", "updated_at"])

        self.dataset.template = template
        self.dataset.save(update_fields=["template", "updated_at"])
        return template


@dataclass(slots=True)
class DatasetApplyTemplateService:
    """
    Apply a reusable template to an existing dataset while keeping the current source sheet binding.
    """

    dataset: Dataset
    template: DatasetTemplate

    def apply(self) -> Dataset:
        current_sheet_name = str(self.dataset.mapping_config.get("source", {}).get("sheet_name") or "")
        mapping_config = {
            **self.template.mapping_config,
            "source": {
                **self.template.mapping_config.get("source", {}),
                "sheet_name": current_sheet_name,
            },
        }
        self.dataset.template = self.template
        self.dataset.mapping_config = mapping_config
        update_fields = ["template", "mapping_config", "updated_at"]
        if self.dataset.status == Dataset.Status.VALIDATED:
            self.dataset.status = Dataset.Status.DRAFT
            self.dataset.normalized_payload = {}
            update_fields.extend(["status", "normalized_payload"])
        self.dataset.save(update_fields=update_fields)
        return self.dataset

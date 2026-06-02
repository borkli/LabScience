from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from openpyxl import Workbook
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from organizations.models import Department, Organization
from studies.models import Experiment, Study

from .models import Dataset, DatasetTemplate, SourceFile


class ImportsApiTests(APITestCase):
    def setUp(self):
        self.media_dir = TemporaryDirectory()
        self.override = override_settings(MEDIA_ROOT=Path(self.media_dir.name))
        self.override.enable()

        self.organization = Organization.objects.create(name="ВНИИГРЖ")
        self.department = Department.objects.create(
            organization=self.organization,
            name="Лаборатория репродуктивных технологий",
        )
        self.other_department = Department.objects.create(
            organization=self.organization,
            name="Лаборатория генетического анализа",
        )

        self.researcher = User.objects.create_user(
            email="researcher@example.com",
            password="StrongPassword123",
            role=User.Role.RESEARCHER,
            department=self.department,
        )
        self.other_researcher = User.objects.create_user(
            email="other@example.com",
            password="StrongPassword123",
            role=User.Role.RESEARCHER,
            department=self.other_department,
        )

        self.study = Study.objects.create(
            title="Ооциты",
            department=self.department,
            created_by=self.researcher,
        )
        self.experiment = Experiment.objects.create(
            title="Титан. серия 1",
            study=self.study,
        )
        self.foreign_study = Study.objects.create(
            title="Генотипирование",
            department=self.other_department,
            created_by=self.other_researcher,
        )
        self.foreign_experiment = Experiment.objects.create(
            title="Чужой эксперимент",
            study=self.foreign_study,
        )

    def tearDown(self):
        self.override.disable()
        self.media_dir.cleanup()

    def test_upload_xlsx_source_file(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("experiment-source-file-list", kwargs={"experiment_id": self.experiment.id}),
            {"file": self._build_workbook_file()},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        source_file = SourceFile.objects.get(id=response.data["id"])
        self.assertEqual(source_file.experiment, self.experiment)
        self.assertEqual(source_file.file_type, SourceFile.FileType.XLSX)
        self.assertEqual(source_file.parse_status, SourceFile.ParseStatus.PARSED)
        self.assertEqual(response.data["preview_metadata"]["sheet_count"], 2)
        self.assertEqual(response.data["preview_metadata"]["sheets"][0]["name"], "Лист1")

    def test_upload_rejects_unsupported_extension(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("experiment-source-file-list", kwargs={"experiment_id": self.experiment.id}),
            {
                "file": SimpleUploadedFile(
                    "series.csv",
                    b"group,value\ncontrol,1\n",
                    content_type="text/csv",
                )
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("file", response.data)

    def test_researcher_cannot_upload_to_foreign_experiment(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("experiment-source-file-list", kwargs={"experiment_id": self.foreign_experiment.id}),
            {"file": self._build_workbook_file()},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_source_files_list_is_scoped_to_experiment(self):
        self.client.force_authenticate(self.researcher)
        SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("titan-series.xlsx"),
            original_name="titan-series.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={"sheet_count": 1, "sheets": []},
        )

        response = self.client.get(
            reverse("experiment-source-file-list", kwargs={"experiment_id": self.experiment.id})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_source_file_archive_hides_file_from_experiment_list(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("remove-me.xlsx"),
            original_name="remove-me.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={"sheet_count": 1, "sheets": [{"name": "Лист1", "max_row": 2, "max_column": 2}]},
        )

        archive_response = self.client.delete(reverse("source-file-archive", kwargs={"pk": source_file.id}))
        list_response = self.client.get(reverse("experiment-source-file-list", kwargs={"experiment_id": self.experiment.id}))

        self.assertEqual(archive_response.status_code, status.HTTP_200_OK)
        source_file.refresh_from_db()
        self.assertIsNotNone(source_file.deleted_at)
        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual(list_response.data["count"], 0)

    def test_create_dataset_from_selected_sheet(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("titan-series.xlsx"),
            original_name="titan-series.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 2,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                    {"name": "Повторы", "max_row": 2, "max_column": 2},
                ],
            },
        )

        response = self.client.post(
            reverse("experiment-dataset-list", kwargs={"experiment_id": self.experiment.id}),
            {"source_file_id": str(source_file.id), "sheet_name": "Повторы"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["sheet_name"], "Повторы")
        self.assertEqual(response.data["source_file_id"], str(source_file.id))

    def test_create_dataset_from_selected_sheet_with_template(self):
        self.client.force_authenticate(self.researcher)
        source_file = self._create_preview_source_file("from-template.xlsx")
        template = DatasetTemplate.objects.create(
            study=self.study,
            created_by=self.researcher,
            title="Шаблон титана",
            source_sheet_name="Лист1",
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 2,
                "columns": [{"column_index": 1, "role": "value", "label": "Общая"}],
            },
        )

        response = self.client.post(
            reverse("experiment-dataset-list", kwargs={"experiment_id": self.experiment.id}),
            {"source_file_id": str(source_file.id), "sheet_name": "Лист1", "template_id": str(template.id)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["template_id"], str(template.id))
        self.assertEqual(response.data["mapping_config"]["header_row_index"], 2)
        self.assertEqual(response.data["mapping_config"]["columns"][0]["label"], "Общая")

    def test_dataset_mapping_preview_returns_rows(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("preview.xlsx"),
            original_name="preview.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 2,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                    {"name": "Повторы", "max_row": 2, "max_column": 2},
                ],
            },
        )
        dataset = SourceFile.objects.get(id=source_file.id)
        del dataset
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.get(reverse("dataset-mapping-preview", kwargs={"pk": dataset.id}))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["dataset"]["id"], str(dataset.id))
        self.assertEqual(response.data["column_count"], 2)
        self.assertEqual(response.data["rows"][0]["values"], ["group", "value"])
        self.assertEqual(response.data["rows"][1]["values"], ["control", "1"])

    def test_dataset_mapping_preview_formats_percentage_cells(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_percentage_workbook_file("percent-preview.xlsx"),
            original_name="percent-preview.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Проценты",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.get(reverse("dataset-mapping-preview", kwargs={"pk": dataset.id}))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["rows"][1]["values"], ["0.001%", "24"])

    def test_dataset_mapping_update_persists_roles(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("mapping.xlsx"),
            original_name="mapping.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 2,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                    {"name": "Повторы", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.patch(
            reverse("dataset-mapping", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "group", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.assertEqual(dataset.mapping_config["header_row_index"], 1)
        self.assertEqual(dataset.mapping_config["columns"][1]["role"], "value")
        self.assertEqual(dataset.mapping_config["normalization"]["mode"], "flat")

    def test_dataset_save_template_creates_and_links_template(self):
        self.client.force_authenticate(self.researcher)
        source_file = self._create_preview_source_file("template.xlsx")
        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 2,
                "columns": [{"column_index": 1, "role": "value", "label": "Общая"}],
            },
        )

        response = self.client.post(
            reverse("dataset-save-template", kwargs={"pk": dataset.id}),
            {"title": "Шаблон титана"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.assertIsNotNone(dataset.template_id)
        self.assertEqual(response.data["title"], "Шаблон титана")
        self.assertEqual(response.data["source_sheet_name"], "Лист1")

    def test_template_list_can_be_filtered_by_study(self):
        self.client.force_authenticate(self.researcher)
        DatasetTemplate.objects.create(
            study=self.study,
            created_by=self.researcher,
            title="Шаблон 1",
            mapping_config={},
        )
        DatasetTemplate.objects.create(
            study=self.foreign_study,
            created_by=self.other_researcher,
            title="Чужой шаблон",
            mapping_config={},
        )

        response = self.client.get(reverse("template-list"), {"study_id": str(self.study.id)})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "Шаблон 1")

    def test_template_list_returns_linked_tables_count(self):
        self.client.force_authenticate(self.researcher)
        source_file = self._create_preview_source_file("template-count.xlsx")
        template = DatasetTemplate.objects.create(
            study=self.study,
            created_by=self.researcher,
            title="Шаблон для счетчика",
            source_sheet_name="Лист1",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )
        Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            template=template,
            title="Таблица 1",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )
        Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            template=template,
            title="Таблица 2",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.get(reverse("template-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["results"][0]["datasets_count"], 2)

    def test_apply_template_to_existing_dataset_replaces_mapping_and_resets_confirmation(self):
        self.client.force_authenticate(self.researcher)
        source_file = self._create_preview_source_file("apply-template.xlsx")
        template = DatasetTemplate.objects.create(
            study=self.study,
            created_by=self.researcher,
            title="Контекстный шаблон",
            source_sheet_name="Лист1",
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 2,
                "columns": [{"column_index": 1, "role": "value", "label": "Общая"}],
            },
        )
        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            status=Dataset.Status.VALIDATED,
            normalized_payload={"record_count": 1, "records": [{"source_row_index": 2, "context": {}, "metrics": {"value": 1}}]},
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 1,
                "columns": [{"column_index": 0, "role": "group", "label": "Старое"}],
            },
        )

        response = self.client.post(
            reverse("dataset-apply-template", kwargs={"pk": dataset.id}),
            {"template_id": str(template.id)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.assertEqual(dataset.template_id, template.id)
        self.assertEqual(dataset.mapping_config["header_row_index"], 2)
        self.assertEqual(dataset.mapping_config["source"]["sheet_name"], "Лист1")
        self.assertEqual(dataset.status, Dataset.Status.DRAFT)
        self.assertEqual(dataset.normalized_payload, {})

    def test_dataset_mapping_update_persists_explicit_normalization_profile(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("normalization.xlsx"),
            original_name="normalization.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.patch(
            reverse("dataset-mapping", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "group", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
                "normalization": {
                    "mode": "flat",
                    "column_roles": [
                        {"column_index": 0, "label": "group", "role": "context_field", "field_name": "condition"},
                        {"column_index": 1, "label": "value", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [],
                    "context_fields": ["condition"],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.assertEqual(dataset.mapping_config["normalization"]["column_roles"][0]["field_name"], "condition")

    def test_dataset_normalization_preview_returns_flat_records(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("normalized-preview.xlsx"),
            original_name="normalized-preview.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Титан. серия 1 - Лист1",
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "group", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
                "normalization": {
                    "mode": "flat",
                    "column_roles": [
                        {"column_index": 0, "label": "group", "role": "context_field", "field_name": "condition"},
                        {"column_index": 1, "label": "value", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [],
                    "context_fields": ["condition"],
                },
            },
        )

        response = self.client.get(reverse("dataset-normalization-preview", kwargs={"pk": dataset.id}))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["record_count"], 1)
        self.assertEqual(response.data["records"][0]["context"]["condition"], "control")
        self.assertEqual(response.data["records"][0]["metrics"]["value"], 1)

    def test_dataset_normalization_preview_post_builds_contextual_records(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_contextual_workbook_file("contextual.xlsx"),
            original_name="contextual.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 5, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Контекстная таблица",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.post(
            reverse("dataset-normalization-preview", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "ignore", "label": "Условие"},
                    {"column_index": 1, "role": "value", "label": "Значение"},
                ],
                "normalization": {
                    "mode": "contextual",
                    "column_roles": [
                        {"column_index": 1, "label": "Значение", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [
                        {
                            "type": "context_row",
                            "source_column_index": 0,
                            "field_name": "time_point",
                            "match_kind": "contains",
                            "pattern": "ч",
                        },
                        {
                            "type": "context_row",
                            "source_column_index": 0,
                            "field_name": "replicate",
                            "match_kind": "contains",
                            "pattern": "Контроль",
                        },
                        {
                            "type": "data_row",
                            "source_column_index": 0,
                            "field_name": "condition",
                            "match_kind": "non_empty",
                        },
                    ],
                    "context_fields": ["time_point", "replicate", "condition"],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["record_count"], 2)
        self.assertEqual(response.data["records"][0]["context"]["time_point"], "22ч.")
        self.assertEqual(response.data["records"][0]["context"]["replicate"], "Контроль 1")
        self.assertEqual(response.data["records"][0]["context"]["condition"], "0.001")
        self.assertEqual(response.data["records"][0]["metrics"]["value"], 10)
        self.assertEqual(response.data["issues"], [])

    def test_dataset_normalization_preview_ignores_marked_section_until_blank_row(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_contextual_summary_workbook_file("contextual-summary.xlsx"),
            original_name="contextual-summary.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 8, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Контекстная таблица со сводкой",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.post(
            reverse("dataset-normalization-preview", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "ignore", "label": "Условие"},
                    {"column_index": 1, "role": "value", "label": "Значение"},
                ],
                "normalization": {
                    "mode": "contextual",
                    "column_roles": [
                        {"column_index": 1, "label": "Значение", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [
                        {
                            "type": "context_row",
                            "source_column_index": 0,
                            "field_name": "time_point",
                            "match_kind": "contains",
                            "pattern": "ч",
                        },
                        {
                            "type": "ignore_section",
                            "source_column_index": 0,
                            "match_kind": "contains",
                            "pattern": "Общее",
                        },
                        {
                            "type": "data_row",
                            "source_column_index": 0,
                            "field_name": "condition",
                            "match_kind": "non_empty",
                        },
                    ],
                    "context_fields": ["time_point", "condition"],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["record_count"], 2)
        self.assertEqual([item["source_row_index"] for item in response.data["records"]], [3, 4])
        self.assertEqual(response.data["issues"], [])

    def test_dataset_normalization_preview_ignores_marked_rows_until_end_of_sheet(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_contextual_summary_workbook_file("contextual-tail.xlsx"),
            original_name="contextual-tail.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 8, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Контекстная таблица со сводным хвостом",
            mapping_config={"source": {"sheet_name": "Лист1"}, "header_row_index": 1, "columns": []},
        )

        response = self.client.post(
            reverse("dataset-normalization-preview", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "ignore", "label": "Условие"},
                    {"column_index": 1, "role": "value", "label": "Значение"},
                ],
                "normalization": {
                    "mode": "contextual",
                    "column_roles": [
                        {"column_index": 1, "label": "Значение", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [
                        {
                            "type": "context_row",
                            "source_column_index": 0,
                            "field_name": "time_point",
                            "match_kind": "contains",
                            "pattern": "ч",
                        },
                        {
                            "type": "ignore_tail",
                            "source_column_index": 0,
                            "match_kind": "contains",
                            "pattern": "Общее",
                        },
                        {
                            "type": "data_row",
                            "source_column_index": 0,
                            "field_name": "condition",
                            "match_kind": "non_empty",
                        },
                    ],
                    "context_fields": ["time_point", "condition"],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["record_count"], 2)
        self.assertEqual([item["source_row_index"] for item in response.data["records"]], [3, 4])
        self.assertEqual(response.data["issues"], [])

    def test_dataset_confirm_normalization_persists_normalized_payload(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("confirm.xlsx"),
            original_name="confirm.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Подтверждение датасета",
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "group", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
                "normalization": {
                    "mode": "flat",
                    "column_roles": [
                        {"column_index": 0, "label": "group", "role": "context_field", "field_name": "condition"},
                        {"column_index": 1, "label": "value", "role": "metric", "field_name": "value"},
                    ],
                    "row_rules": [],
                    "context_fields": ["condition"],
                },
            },
        )

        response = self.client.post(reverse("dataset-confirm-normalization", kwargs={"pk": dataset.id}))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.experiment.refresh_from_db()
        self.assertEqual(dataset.status, Dataset.Status.VALIDATED)
        self.assertEqual(dataset.normalized_payload["record_count"], 1)
        self.assertEqual(dataset.normalized_payload["records"][0]["metrics"]["value"], 1)
        self.assertEqual(self.experiment.status, Experiment.Status.ACTIVE)

    def test_updating_confirmed_dataset_mapping_resets_confirmation(self):
        self.client.force_authenticate(self.researcher)
        source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file("reconfigure.xlsx"),
            original_name="reconfigure.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 1,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                ],
            },
        )
        from .models import Dataset

        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=source_file,
            title="Перенастройка таблицы",
            status=Dataset.Status.VALIDATED,
            normalized_payload={"record_count": 1, "records": [{"source_row_index": 2, "context": {}, "metrics": {"value": 1}}]},
            mapping_config={
                "source": {"sheet_name": "Лист1"},
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "group", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
            },
        )

        response = self.client.patch(
            reverse("dataset-mapping", kwargs={"pk": dataset.id}),
            {
                "header_row_index": 1,
                "columns": [
                    {"column_index": 0, "role": "ignore", "label": "group"},
                    {"column_index": 1, "role": "value", "label": "value"},
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        dataset.refresh_from_db()
        self.assertEqual(dataset.status, Dataset.Status.DRAFT)
        self.assertEqual(dataset.normalized_payload, {})

    def _create_preview_source_file(self, filename: str) -> SourceFile:
        return SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.researcher,
            file=self._build_workbook_file(filename),
            original_name=filename,
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={
                "sheet_count": 2,
                "sheets": [
                    {"name": "Лист1", "max_row": 2, "max_column": 2},
                    {"name": "Повторы", "max_row": 2, "max_column": 2},
                ],
            },
        )

    def _build_workbook_file(self, filename: str = "titan-series.xlsx") -> SimpleUploadedFile:
        workbook = Workbook()
        first_sheet = workbook.active
        first_sheet.title = "Лист1"
        first_sheet.append(["group", "value"])
        first_sheet.append(["control", 1])

        second_sheet = workbook.create_sheet("Повторы")
        second_sheet.append(["replicate", "value"])
        second_sheet.append([1, 2])

        file_buffer = BytesIO()
        workbook.save(file_buffer)
        file_buffer.seek(0)
        return SimpleUploadedFile(
            filename,
            file_buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    def _build_contextual_workbook_file(self, filename: str = "contextual.xlsx") -> SimpleUploadedFile:
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "Лист1"
        sheet.append(["Условие", "Значение"])
        sheet.append(["22ч.", None])
        sheet.append(["Контроль 1", None])
        sheet.append(["0.001", 10])
        sheet.append(["0.0001", 11])

        file_buffer = BytesIO()
        workbook.save(file_buffer)
        file_buffer.seek(0)
        return SimpleUploadedFile(
            filename,
            file_buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    def _build_contextual_summary_workbook_file(self, filename: str = "contextual-summary.xlsx") -> SimpleUploadedFile:
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "Лист1"
        sheet.append(["Условие", "Значение"])
        sheet.append(["22ч.", ""])
        sheet.append(["0.1 %", 10])
        sheet.append(["0.01 %", 12])
        sheet.append(["Общее", 22])
        sheet.append(["0.1 %", 22])
        sheet.append(["0.01 %", 22])
        sheet.append(["", ""])

        file_buffer = BytesIO()
        workbook.save(file_buffer)
        file_buffer.seek(0)
        return SimpleUploadedFile(
            filename,
            file_buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    def _build_percentage_workbook_file(self, filename: str = "percent-preview.xlsx") -> SimpleUploadedFile:
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "Лист1"
        sheet.append(["Концентрация", "Сумма"])
        sheet.append([0.00001, 24])
        sheet["A2"].number_format = "0.000%"

        file_buffer = BytesIO()
        workbook.save(file_buffer)
        file_buffer.seek(0)
        return SimpleUploadedFile(
            filename,
            file_buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

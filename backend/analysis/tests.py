from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from openpyxl import Workbook
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from imports.models import Dataset, SourceFile
from organizations.models import Department, Organization
from studies.models import Experiment, Study


class AnalysisApiTests(APITestCase):
    def setUp(self):
        self.media_dir = TemporaryDirectory()
        self.override = override_settings(MEDIA_ROOT=Path(self.media_dir.name))
        self.override.enable()

        organization = Organization.objects.create(name="ВНИИГРЖ")
        department = Department.objects.create(organization=organization, name="Лаборатория")
        self.user = User.objects.create_user(
            email="researcher@example.com",
            password="StrongPassword123",
            role=User.Role.RESEARCHER,
            department=department,
        )
        study = Study.objects.create(title="Исследование", department=department, created_by=self.user)
        self.experiment = Experiment.objects.create(title="Эксперимент", study=study)
        self.source_file = SourceFile.objects.create(
            experiment=self.experiment,
            uploaded_by=self.user,
            file=self._build_workbook_file("analysis.xlsx"),
            original_name="analysis.xlsx",
            file_type=SourceFile.FileType.XLSX,
            size_bytes=1024,
            checksum="abc",
            parse_status=SourceFile.ParseStatus.PARSED,
            preview_metadata={"sheet_count": 1, "sheets": [{"name": "Лист1", "max_row": 2, "max_column": 2}]},
        )

    def tearDown(self):
        self.override.disable()
        self.media_dir.cleanup()

    def test_create_descriptive_analysis_run(self):
        self.client.force_authenticate(self.user)
        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=self.source_file,
            title="Подтвержденная таблица",
            status=Dataset.Status.VALIDATED,
            mapping_config={
                "normalization": {
                    "field_labels": {
                        "level_1": "Серия",
                        "level_2": "Повтор",
                        "condition": "Доза",
                    }
                }
            },
            normalized_payload={
                "records": [
                    {"context": {"level_1": "22ч.", "level_2": "Повтор 1", "condition": "Контроль"}, "metrics": {"total_count": 10}},
                    {"context": {"level_1": "22ч.", "level_2": "Повтор 2", "condition": "Контроль"}, "metrics": {"total_count": 12}},
                    {"context": {"level_1": "22ч.", "level_2": "Повтор 1", "condition": "Опыт"}, "metrics": {"total_count": 7}},
                    {"context": {"level_1": "22ч.", "level_2": "Повтор 2", "condition": "Опыт"}, "metrics": {"total_count": 9}},
                ]
            },
        )

        response = self.client.post(reverse("dataset-analysis-run-list", kwargs={"dataset_id": dataset.id}), {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "completed")
        self.assertEqual(len(response.data["computed_results"]), 2)
        control_result = next(item for item in response.data["computed_results"] if item["group_name"].endswith("Контроль"))
        self.assertEqual(control_result["group_name"], "Серия: 22ч.; Доза: Контроль")
        self.assertEqual(control_result["value"]["context_labels"]["level_1"], "Серия")
        self.assertEqual(control_result["value"]["context_labels"]["condition"], "Доза")
        self.assertEqual(control_result["value"]["n"], 2)
        self.assertEqual(control_result["value"]["mean"], 11.0)
        self.assertEqual(control_result["value"]["median"], 11.0)
        self.assertEqual(control_result["value"]["confidence_interval"]["level"], 0.95)
        self.assertLess(control_result["value"]["confidence_interval"]["low"], 11.0)
        self.assertGreater(control_result["value"]["confidence_interval"]["high"], 11.0)

    def test_reject_analysis_for_unconfirmed_table(self):
        self.client.force_authenticate(self.user)
        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=self.source_file,
            title="Черновик таблицы",
            status=Dataset.Status.DRAFT,
            normalized_payload={"records": [{"context": {}, "metrics": {"value": 1}}]},
        )

        response = self.client.post(reverse("dataset-analysis-run-list", kwargs={"dataset_id": dataset.id}), {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)

    def test_list_experiment_analysis_runs(self):
        self.client.force_authenticate(self.user)
        dataset = Dataset.objects.create(
            experiment=self.experiment,
            source_file=self.source_file,
            title="Подтвержденная таблица",
            status=Dataset.Status.VALIDATED,
            normalized_payload={"records": [{"context": {}, "metrics": {"value": 1}}]},
        )
        self.client.post(reverse("dataset-analysis-run-list", kwargs={"dataset_id": dataset.id}), {}, format="json")

        response = self.client.get(reverse("experiment-analysis-run-list", kwargs={"experiment_id": self.experiment.id}))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["method"], "descriptive")

    def _build_workbook_file(self, filename: str) -> SimpleUploadedFile:
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = "Лист1"
        worksheet.append(["group", "value"])
        worksheet.append(["control", 1])

        from io import BytesIO

        buffer = BytesIO()
        workbook.save(buffer)
        buffer.seek(0)
        return SimpleUploadedFile(
            filename,
            buffer.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

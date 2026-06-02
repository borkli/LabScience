from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from organizations.models import Department, Organization

from .models import Experiment, Study


class StudiesApiTests(APITestCase):
    def setUp(self):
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
        self.manager = User.objects.create_user(
            email="manager@example.com",
            password="StrongPassword123",
            role=User.Role.MANAGER,
            department=self.department,
        )
        self.admin = User.objects.create_superuser(
            email="admin@example.com",
            password="StrongPassword123",
        )

        self.study = Study.objects.create(
            title="Ооциты",
            department=self.department,
            created_by=self.researcher,
        )
        self.other_study = Study.objects.create(
            title="Генотипирование",
            department=self.other_department,
            created_by=self.other_researcher,
        )

    def test_researcher_creates_study_in_own_department(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("study-list"),
            {"title": "Новая серия", "description": "Описание"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        study = Study.objects.get(id=response.data["id"])
        self.assertEqual(study.department, self.department)
        self.assertEqual(study.created_by, self.researcher)
        self.assertEqual(response.data["status"], Study.Status.DRAFT)

    def test_researcher_without_department_cannot_create_study(self):
        user = User.objects.create_user(
            email="no-department@example.com",
            password="StrongPassword123",
            role=User.Role.RESEARCHER,
        )
        self.client.force_authenticate(user)

        response = self.client.post(reverse("study-list"), {"title": "Без подразделения"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("department_id", response.data)

    def test_researcher_sees_only_own_studies(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.get(reverse("study-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        titles = {item["title"] for item in response.data["results"]}
        self.assertEqual(titles, {"Ооциты"})

    def test_manager_sees_department_studies(self):
        Study.objects.create(
            title="Исследование коллеги",
            department=self.department,
            created_by=self.manager,
        )
        self.client.force_authenticate(self.manager)

        response = self.client.get(reverse("study-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        titles = {item["title"] for item in response.data["results"]}
        self.assertEqual(titles, {"Ооциты", "Исследование коллеги"})

    def test_admin_sees_all_studies_and_can_set_department(self):
        self.client.force_authenticate(self.admin)

        list_response = self.client.get(reverse("study-list"))
        create_response = self.client.post(
            reverse("study-list"),
            {"title": "Админское исследование", "department_id": str(self.other_department.id)},
            format="json",
        )

        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual(list_response.data["count"], 2)
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        created_study = Study.objects.get(id=create_response.data["id"])
        self.assertEqual(created_study.department, self.other_department)

    def test_foreign_study_direct_access_returns_not_found(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.get(reverse("study-detail", kwargs={"pk": self.other_study.id}))

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_create_experiment_inside_accessible_study(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("study-experiments", kwargs={"pk": self.study.id}),
            {
                "title": "Титан 2: серия 1",
                "description": "Контроль и опыт",
                "started_at": "2026-04-12",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        experiment = Experiment.objects.get(id=response.data["id"])
        self.assertEqual(experiment.study, self.study)

    def test_create_experiment_rejects_invalid_dates(self):
        self.client.force_authenticate(self.researcher)

        response = self.client.post(
            reverse("study-experiments", kwargs={"pk": self.study.id}),
            {
                "title": "Некорректные даты",
                "started_at": "2026-04-12",
                "finished_at": "2026-04-10",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("finished_at", response.data)

    def test_delete_archives_study_and_experiment(self):
        experiment = Experiment.objects.create(title="Серия", study=self.study)
        self.client.force_authenticate(self.researcher)

        study_response = self.client.delete(reverse("study-detail", kwargs={"pk": self.study.id}))
        experiment_response = self.client.delete(reverse("experiment-detail", kwargs={"pk": experiment.id}))

        self.assertEqual(study_response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(experiment_response.status_code, status.HTTP_204_NO_CONTENT)
        self.study.refresh_from_db()
        experiment.refresh_from_db()
        self.assertEqual(self.study.status, Study.Status.ARCHIVED)
        self.assertEqual(experiment.status, Experiment.Status.ARCHIVED)

    def test_departments_scope_depends_on_role(self):
        self.client.force_authenticate(self.researcher)
        researcher_response = self.client.get(reverse("department-list"))

        self.client.force_authenticate(self.admin)
        admin_response = self.client.get(reverse("department-list"))

        self.assertEqual(researcher_response.status_code, status.HTTP_200_OK)
        self.assertEqual(researcher_response.data["count"], 1)
        self.assertEqual(admin_response.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_response.data["count"], 2)

    def test_openapi_schema_is_generated(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get(reverse("schema"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)

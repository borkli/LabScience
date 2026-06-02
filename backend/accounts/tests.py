import os
from unittest.mock import patch

from django.conf import settings
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import User
from organizations.models import Department, Organization


class AuthFlowTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            login="researcher",
            email="researcher@example.com",
            password="StrongPassword123",
            first_name="Анна",
            last_name="Иванова",
        )

    def test_login_sets_refresh_cookie_and_returns_access(self):
        response = self.client.post(
            reverse("auth-login"),
            {
                "login": "researcher@example.com",
                "password": "StrongPassword123",
                "remember_me": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertEqual(response.data["user"]["email"], "researcher@example.com")
        self.assertEqual(response.data["user"]["login"], "researcher")
        self.assertIn(settings.JWT_REFRESH_COOKIE_NAME, response.cookies)
        self.assertTrue(response.cookies[settings.JWT_REFRESH_COOKIE_NAME]["httponly"])

    def test_login_accepts_login_value(self):
        response = self.client.post(
            reverse("auth-login"),
            {
                "login": "researcher",
                "password": "StrongPassword123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["login"], "researcher")

    def test_refresh_rotates_cookie_and_returns_new_access(self):
        login_response = self.client.post(
            reverse("auth-login"),
            {"login": "researcher@example.com", "password": "StrongPassword123"},
            format="json",
        )
        self.client.cookies[settings.JWT_REFRESH_COOKIE_NAME] = login_response.cookies[
            settings.JWT_REFRESH_COOKIE_NAME
        ].value

        response = self.client.post(reverse("auth-refresh"), {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn(settings.JWT_REFRESH_COOKIE_NAME, response.cookies)

    def test_logout_deletes_refresh_cookie(self):
        login_response = self.client.post(
            reverse("auth-login"),
            {"login": "researcher@example.com", "password": "StrongPassword123"},
            format="json",
        )
        self.client.cookies[settings.JWT_REFRESH_COOKIE_NAME] = login_response.cookies[
            settings.JWT_REFRESH_COOKIE_NAME
        ].value

        response = self.client.post(reverse("auth-logout"), {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(response.cookies[settings.JWT_REFRESH_COOKIE_NAME].value, "")

    def test_me_requires_access_token(self):
        login_response = self.client.post(
            reverse("auth-login"),
            {"login": "researcher@example.com", "password": "StrongPassword123"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_response.data['access']}")

        response = self.client.get(reverse("auth-me"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "researcher@example.com")

    def test_password_reset_request_returns_neutral_response(self):
        response = self.client.post(
            reverse("auth-password-reset-request"),
            {"email": "unknown@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)


class EnsureDemoUserCommandTests(APITestCase):
    def setUp(self):
        self.organization = Organization.objects.create(name="Demo Institute")
        self.department = Department.objects.create(
            organization=self.organization,
            name="Demo Department",
        )

    def test_command_creates_demo_user_when_missing(self):
        env = {
            "DEMO_USER_ENABLED": "true",
            "DEMO_USER_ID": "49cd11ae-4a01-4935-a33e-21adf9111304",
            "DEMO_USER_EMAIL": "researcher@example.com",
            "DEMO_USER_PASSWORD": "researcher",
            "DEMO_USER_LOGIN": "ilya.b",
            "DEMO_USER_FIRST_NAME": "Илья",
            "DEMO_USER_LAST_NAME": "Б.",
            "DEMO_USER_POSITION": "исследователь",
            "DEMO_USER_DEPARTMENT_ID": str(self.department.id),
        }

        with patch.dict(os.environ, env, clear=False):
            call_command("ensure_demo_user")

        user = User.objects.get(email="researcher@example.com")
        self.assertEqual(str(user.id), env["DEMO_USER_ID"])
        self.assertEqual(user.login, "ilya.b")
        self.assertEqual(user.department, self.department)
        self.assertTrue(user.check_password("researcher"))
        self.assertTrue(user.is_active)

    def test_command_resets_password_and_profile_for_existing_user(self):
        user = User.objects.create_user(
            email="researcher@example.com",
            password="old-password",
            login="old-login",
            first_name="Old",
            last_name="Name",
        )

        env = {
            "DEMO_USER_ENABLED": "true",
            "DEMO_USER_EMAIL": "researcher@example.com",
            "DEMO_USER_PASSWORD": "researcher",
            "DEMO_USER_LOGIN": "ilya.b",
            "DEMO_USER_FIRST_NAME": "Илья",
            "DEMO_USER_LAST_NAME": "Б.",
            "DEMO_USER_POSITION": "исследователь",
            "DEMO_USER_DEPARTMENT_ID": str(self.department.id),
        }

        with patch.dict(os.environ, env, clear=False):
            call_command("ensure_demo_user")

        user.refresh_from_db()
        self.assertEqual(user.login, "ilya.b")
        self.assertEqual(user.first_name, "Илья")
        self.assertEqual(user.last_name, "Б.")
        self.assertEqual(user.position, "исследователь")
        self.assertEqual(user.department, self.department)
        self.assertTrue(user.check_password("researcher"))

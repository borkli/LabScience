import os
import uuid

from django.core.management.base import BaseCommand, CommandError

from accounts.models import User
from organizations.models import Department


def _env_flag(name: str, *, default: bool = False) -> bool:
    raw_value = os.environ.get(name)
    if raw_value is None:
        return default
    return raw_value.strip().lower() in {"1", "true", "yes", "on"}


class Command(BaseCommand):
    help = "Ensure that the demo user exists with the expected credentials."

    def handle(self, *args, **options):
        if not _env_flag("DEMO_USER_ENABLED"):
            self.stdout.write("Demo user sync skipped: DEMO_USER_ENABLED is not set.")
            return

        email = (os.environ.get("DEMO_USER_EMAIL") or "").strip().lower()
        password = os.environ.get("DEMO_USER_PASSWORD") or ""
        login = (os.environ.get("DEMO_USER_LOGIN") or email.split("@", 1)[0]).strip().lower()
        role = (os.environ.get("DEMO_USER_ROLE") or User.Role.RESEARCHER).strip().lower()

        if not email:
            raise CommandError("DEMO_USER_EMAIL is required when DEMO_USER_ENABLED=true.")
        if not password:
            raise CommandError("DEMO_USER_PASSWORD is required when DEMO_USER_ENABLED=true.")
        if not login:
            raise CommandError("DEMO_USER_LOGIN resolved to an empty value.")
        if role not in User.Role.values:
            raise CommandError(f"Unsupported DEMO_USER_ROLE: {role}")

        demo_user_id = (os.environ.get("DEMO_USER_ID") or "").strip()
        department_id = (os.environ.get("DEMO_USER_DEPARTMENT_ID") or "").strip()
        department = None

        if department_id:
            department = Department.objects.filter(id=department_id).first()
            if department is None:
                raise CommandError(f"Department {department_id} was not found.")

        user = None
        if demo_user_id:
            user = User.objects.filter(id=demo_user_id).first()

        if user is None:
            user = User.objects.filter(email__iexact=email).first()

        defaults = {
            "email": email,
            "login": login,
            "first_name": (os.environ.get("DEMO_USER_FIRST_NAME") or "").strip(),
            "last_name": (os.environ.get("DEMO_USER_LAST_NAME") or "").strip(),
            "middle_name": (os.environ.get("DEMO_USER_MIDDLE_NAME") or "").strip(),
            "position": (os.environ.get("DEMO_USER_POSITION") or "").strip(),
            "role": role,
            "department": department,
            "is_active": True,
        }

        if user is None:
            create_kwargs = dict(defaults)
            if demo_user_id:
                create_kwargs["id"] = uuid.UUID(demo_user_id)
            user = User(**create_kwargs)
        else:
            for field_name, field_value in defaults.items():
                setattr(user, field_name, field_value)

        user.set_password(password)
        user.save()

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo user is ready: id={user.id} email={user.email} login={user.login} role={user.role}"
            )
        )

import uuid

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email: str, password: str | None, **extra_fields):
        if not email:
            raise ValueError("Email обязателен.")

        email = self.normalize_email(email)
        login = (extra_fields.pop("login", "") or "").strip().lower()
        if not login:
            login = self._build_default_login(email=email)
        user = self.model(email=email, login=login, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", User.Role.ADMIN)

        if not extra_fields.get("is_staff"):
            raise ValueError("Superuser должен иметь is_staff=True.")
        if not extra_fields.get("is_superuser"):
            raise ValueError("Superuser должен иметь is_superuser=True.")

        return self._create_user(email, password, **extra_fields)

    def _build_default_login(self, *, email: str) -> str:
        base_login = email.split("@", 1)[0].strip().lower() or "user"
        candidate = base_login
        suffix = 1
        while self.model.objects.filter(login__iexact=candidate).exists():
            suffix += 1
            candidate = f"{base_login}{suffix}"
        return candidate


class User(AbstractUser):
    class Role(models.TextChoices):
        RESEARCHER = "researcher", "Исследователь"
        MANAGER = "manager", "Руководитель"
        ADMIN = "admin", "Администратор"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None
    login = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    middle_name = models.CharField(max_length=150, blank=True)
    position = models.CharField(max_length=255, blank=True)
    role = models.CharField(max_length=32, choices=Role.choices, default=Role.RESEARCHER)
    department = models.ForeignKey(
        "organizations.Department",
        on_delete=models.PROTECT,
        related_name="users",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []
    objects = UserManager()

    class Meta:
        ordering = ("last_name", "first_name", "login", "email")

    def __str__(self) -> str:
        return self.login or self.email

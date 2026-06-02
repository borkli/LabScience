from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class LabScienceUserAdmin(UserAdmin):
    list_display = ("email", "last_name", "first_name", "role", "department", "is_active")
    list_filter = ("role", "department", "is_active", "is_staff")
    search_fields = ("email", "last_name", "first_name", "middle_name")
    ordering = ("email",)
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Персональные данные", {"fields": ("last_name", "first_name", "middle_name", "position")}),
        ("Доступ", {"fields": ("role", "department", "is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Даты", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "password1", "password2", "role", "department", "is_staff", "is_superuser"),
        }),
    )

# Register your models here.

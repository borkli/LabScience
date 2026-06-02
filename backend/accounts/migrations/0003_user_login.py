# Generated manually for safe login backfill.

from django.db import migrations, models


def populate_user_logins(apps, schema_editor):
    user_model = apps.get_model("accounts", "User")

    existing_logins = {
        login.lower()
        for login in user_model.objects.exclude(login__isnull=True).exclude(login="").values_list("login", flat=True)
    }

    for user in user_model.objects.order_by("date_joined", "email", "id"):
        if user.login:
            continue

        email = (user.email or "").strip().lower()
        base_login = email.split("@", 1)[0] or "user"
        candidate = base_login
        suffix = 1

        while candidate.lower() in existing_logins:
            suffix += 1
            candidate = f"{base_login}{suffix}"

        user.login = candidate
        user.save(update_fields=["login"])
        existing_logins.add(candidate.lower())


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0002_alter_user_managers"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="login",
            field=models.CharField(blank=True, max_length=150, null=True, unique=True),
        ),
        migrations.RunPython(populate_user_logins, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="user",
            name="login",
            field=models.CharField(max_length=150, unique=True),
        ),
        migrations.AlterModelOptions(
            name="user",
            options={"ordering": ("last_name", "first_name", "login", "email")},
        ),
    ]

from django.db.models import Q
from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    login = serializers.CharField(read_only=True)
    department_id = serializers.UUIDField(source="department.id", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "login",
            "email",
            "first_name",
            "last_name",
            "middle_name",
            "position",
            "role",
            "department_id",
            "department_name",
        )


class LoginSerializer(serializers.Serializer):
    login = serializers.CharField()
    password = serializers.CharField(trim_whitespace=False, write_only=True)
    remember_me = serializers.BooleanField(default=False, required=False)

    def validate(self, attrs):
        identifier = attrs["login"].strip()
        user = (
            User.objects.filter(Q(login__iexact=identifier) | Q(email__iexact=identifier))
            .order_by("id")
            .first()
        )

        if user is None or not user.check_password(attrs["password"]):
            raise serializers.ValidationError("Неверный логин, e-mail или пароль.")

        if not user.is_active:
            raise serializers.ValidationError("Пользователь заблокирован.")

        attrs["user"] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

from django.contrib.auth import get_user_model
from django.db.models import Q

User = get_user_model()


def is_admin(user: User) -> bool:
    return bool(user and user.is_authenticated and (user.is_superuser or user.role == User.Role.ADMIN))


def is_manager(user: User) -> bool:
    return bool(user and user.is_authenticated and user.role == User.Role.MANAGER)


def visible_study_filter(user: User) -> Q:
    if is_admin(user):
        return Q()

    if is_manager(user):
        return Q(department=user.department)

    return Q(created_by=user)


from rest_framework import viewsets

from studies.access import is_admin, is_manager

from .models import Department
from .serializers import DepartmentSerializer


class DepartmentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DepartmentSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = Department.objects.filter(is_active=True, organization__is_active=True).select_related(
            "organization"
        )

        if not user.is_authenticated:
            return queryset.none()

        if is_admin(user):
            return queryset

        if is_manager(user) or user.department_id:
            return queryset.filter(id=user.department_id)

        return queryset.none()

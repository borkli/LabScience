from rest_framework import serializers

from .models import Department, Organization


class OrganizationBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ("id", "name")


class DepartmentSerializer(serializers.ModelSerializer):
    organization = OrganizationBriefSerializer(read_only=True)

    class Meta:
        model = Department
        fields = ("id", "name", "description", "organization")


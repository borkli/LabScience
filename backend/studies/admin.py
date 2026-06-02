from django.contrib import admin

from .models import Experiment, Study


@admin.register(Study)
class StudyAdmin(admin.ModelAdmin):
    list_display = ("title", "department", "status", "created_by", "created_at")
    search_fields = ("title", "description")
    list_filter = ("department", "status")


@admin.register(Experiment)
class ExperimentAdmin(admin.ModelAdmin):
    list_display = ("title", "study", "status", "started_at", "finished_at", "created_at")
    search_fields = ("title", "description", "study__title")
    list_filter = ("status", "study")

# Register your models here.

from django.contrib import admin

from .models import AnalysisRun, ComputedResult


@admin.register(AnalysisRun)
class AnalysisRunAdmin(admin.ModelAdmin):
    list_display = ("dataset", "method", "status", "started_by", "created_at", "completed_at")
    search_fields = ("dataset__title", "method")
    list_filter = ("status", "method")


@admin.register(ComputedResult)
class ComputedResultAdmin(admin.ModelAdmin):
    list_display = ("metric_name", "group_name", "result_type", "analysis_run", "created_at")
    search_fields = ("metric_name", "group_name", "result_type")
    list_filter = ("result_type",)

# Register your models here.

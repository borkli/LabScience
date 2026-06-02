from django.contrib import admin

from .models import Dataset, SourceFile


@admin.register(SourceFile)
class SourceFileAdmin(admin.ModelAdmin):
    list_display = ("original_name", "experiment", "file_type", "parse_status", "uploaded_by", "size_bytes", "created_at")
    search_fields = ("original_name", "checksum")
    list_filter = ("file_type", "parse_status")


@admin.register(Dataset)
class DatasetAdmin(admin.ModelAdmin):
    list_display = ("title", "experiment", "status", "source_file", "created_at")
    search_fields = ("title", "experiment__title")
    list_filter = ("status",)

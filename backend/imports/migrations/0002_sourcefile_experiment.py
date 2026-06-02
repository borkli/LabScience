from django.db import migrations, models
import django.db.models.deletion


def populate_source_file_experiments(apps, schema_editor):
    SourceFile = apps.get_model("imports", "SourceFile")

    for source_file in SourceFile.objects.filter(experiment__isnull=True):
        dataset = source_file.datasets.select_related("experiment").first()
        if dataset is not None:
            source_file.experiment_id = dataset.experiment_id
            source_file.save(update_fields=["experiment"])


class Migration(migrations.Migration):
    dependencies = [
        ("studies", "0001_initial"),
        ("imports", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="sourcefile",
            name="experiment",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="source_files",
                to="studies.experiment",
            ),
        ),
        migrations.RunPython(populate_source_file_experiments, migrations.RunPython.noop),
    ]

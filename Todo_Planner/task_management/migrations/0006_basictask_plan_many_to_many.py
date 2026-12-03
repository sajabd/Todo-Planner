from django.db import migrations, models
import django.db.models.deletion


def copy_legacy_plan(apps, schema_editor):
    BasicTask = apps.get_model("task_management", "BasicTask")
    for task in BasicTask.objects.exclude(legacy_plan__isnull=True).iterator():
        task.plan.add(task.legacy_plan_id)


class Migration(migrations.Migration):

    dependencies = [
        ("planner", "0001_initial"),
        ("task_management", "0005_task_unique_rule_occurrence_task"),
    ]

    operations = [
        # Keep the existing single plan link under a temporary name so it can
        # be copied into the new many-to-many relation without losing data.
        migrations.RenameField(
            model_name="basictask",
            old_name="plan",
            new_name="legacy_plan",
        ),
        migrations.AlterField(
            model_name="basictask",
            name="legacy_plan",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="legacy_tasks",
                to="planner.plan",
            ),
        ),
        migrations.AddField(
            model_name="basictask",
            name="plan",
            field=models.ManyToManyField(
                blank=True,
                related_name="tasks",
                to="planner.plan",
            ),
        ),
        migrations.RunPython(copy_legacy_plan, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name="basictask",
            name="legacy_plan",
        ),
    ]

from django.apps import AppConfig


class TaskManagementConfig(AppConfig):
    name = 'task_management'


class TaskManagementConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "task_management"

    def ready(self):
        from . import signals

from contextvars import ContextVar
from django.apps import apps
from django.db import transaction
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from .services.automation_service import AutomationService

_processing_task_ids: ContextVar[frozenset] = ContextVar(
    "_processing_task_ids", default=frozenset()
)


def _get_automation_service():
    Task = apps.get_model("task_management", "Task")
    BasicTask = apps.get_model("task_management", "BasicTask")
    AutomaticRule = apps.get_model("task_management", "AutomaticRule")
    return AutomationService(Task, BasicTask, AutomaticRule)


@receiver(pre_save, sender="task_management.Task")
def capture_previous_task_status(sender, instance, **kwargs):
    if not instance.pk:
        instance._previous_status = None
        return
    try:
        old = sender.objects.only("status").get(pk=instance.pk)
        instance._previous_status = old.status
    except sender.DoesNotExist:
        instance._previous_status = None


@receiver(post_save, sender="task_management.Task")
def handle_task_created_or_completed(sender, instance, created, **kwargs):
    active_ids = _processing_task_ids.get()
    if instance.pk in active_ids:
        return

    event = None
    if created:
        event = "created"
    elif (
        getattr(instance, "_previous_status", None) != "completed"
        and instance.status == "completed"
    ):
        event = "completed"

    if not event:
        return

    task_id = instance.pk

    def _run_after_commit():
        current_ids = _processing_task_ids.get()
        if task_id in current_ids:
            return
        token = _processing_task_ids.set(current_ids | {task_id})
        try:
            task_obj = (
                sender.objects.select_related("task_info")
                .prefetch_related("task_info__category")
                .filter(pk=task_id)
                .first()
            )
            if task_obj:
                _get_automation_service().handle_event(task_obj, event=event)
        finally:
            _processing_task_ids.reset(token)

    transaction.on_commit(_run_after_commit)
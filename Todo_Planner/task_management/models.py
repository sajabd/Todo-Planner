from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey, GenericRelation
from django.contrib.contenttypes.models import ContentType
from django.db.models import Q, F
from django.db import models

from planner.models import Plan


class BasicTask(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tasks",
    )

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    category = models.ManyToManyField(
        "Category",
        blank=True,
        related_name="tasks",
    )

    plan = models.ManyToManyField(
        Plan,
        blank=True,
        related_name="tasks",
    )


class Task(models.Model):
    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        COMPLETED = "completed", "Completed"

    task_info = models.OneToOneField(
        BasicTask,
        on_delete=models.CASCADE,
        related_name="normal_tasks",
    )

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PLANNED,
    )

    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    occurrence_date = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    actual_duration = models.DurationField(null=True, blank=True)

    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, null=True, blank=True)
    object_id = models.PositiveBigIntegerField(null=True, blank=True)
    rule = GenericForeignKey('content_type', 'object_id')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(start_time__isnull=True)
                    | Q(end_time__isnull=True)
                    | Q(end_time__gte=F('start_time'))
                ),
                name='end_time_after_start_time'
            ),
            models.UniqueConstraint(
                fields=["content_type", "object_id", "occurrence_date"],
                condition=Q(
                    content_type__isnull=False,
                    object_id__isnull=False,
                    occurrence_date__isnull=False,
                ),
                name="unique_rule_occurrence_task",
            ),
        ]

    def __str__(self):
        return self.task_info.title if self.task_info else f"Task {self.pk}"


class FocusSession(models.Model):
    class PeriodState(models.TextChoices):
        WORK = "work", "Work"
        BREAK = "break", "Break"

    task = models.OneToOneField(
        Task,
        on_delete=models.CASCADE,
        related_name="focus_session",
    )

    total_periods = models.PositiveSmallIntegerField(default=4)
    period_number = models.PositiveSmallIntegerField(default=1)
    period_state = models.CharField(
        max_length=5,
        choices=PeriodState.choices,
        default=PeriodState.WORK,
    )

    # Remaining seconds in the current period, so a session can resume exactly.
    time = models.PositiveIntegerField(default=0)

    # Period lengths are stored with the session so it can resume independently
    # of the current form defaults or another device's local settings.
    focus_minutes = models.PositiveSmallIntegerField(default=25)
    break_minutes = models.PositiveSmallIntegerField(default=5)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(total_periods__gte=1),
                name="focus_total_periods_gte_1",
            ),
            models.CheckConstraint(
                condition=(
                    Q(period_number__gte=1)
                    & Q(period_number__lte=F("total_periods"))
                ),
                name="focus_period_number_within_total",
            ),
        ]

    def __str__(self):
        return (
            f"Focus for task {self.task_id} "
            f"({self.period_state} {self.period_number}/{self.total_periods})"
        )


class PeriodicRule(models.Model):
    class Frequency(models.TextChoices):
        DAILY = "daily", "Daily"
        WEEKLY = "weekly", "Weekly"
        MONTHLY = "monthly", "Monthly"
        YEARLY = "yearly", "Yearly"

    task_info = models.ForeignKey(
        BasicTask,
        on_delete=models.CASCADE,
        related_name="periodic_rules",
    )

    frequency = models.CharField(
        max_length=10,
        choices=Frequency.choices,
    )

    time_of_day = models.TimeField()

    # Only used by yearly rules.
    month = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    # Used by monthly and yearly rules.
    day_of_month = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    # Monday=0, Sunday=6.
    weekday = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    # Planned duration, not actual completion duration.
    duration = models.DurationField(
        null=True,
        blank=True,
    )

    tasks = GenericRelation(Task)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.frequency} rule ({self.task_info.user})"


class AutomaticRule(models.Model):
    class TriggerEvent(models.TextChoices):
        CREATED = "created", "Task created"
        COMPLETED = "completed", "Task completed"

    task_info = models.ForeignKey(
        BasicTask,
        on_delete=models.CASCADE,
        related_name="automatic_rule",
    )

    trigger_event = models.CharField(
        max_length=10,
        choices=TriggerEvent.choices,
    )

    # Assumes Category has a user field.
    match_category = models.ForeignKey(
        "Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="matching_automatic_rules",
    )

    # Exact, case-insensitive title matching will be handled
    # by the automation service.
    match_title = models.CharField(
        max_length=255,
        null=True,
        blank=True,
    )

    # Delay between the triggering event and the generated task.
    schedule_delay = models.DurationField(
        null=True,
        blank=True,
        default=None,
    )

    tasks = GenericRelation(Task)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.trigger_event} rule ({self.task_info.user})"


class Category(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="categories",
    )

    name = models.CharField(max_length=200)
    color = models.CharField(max_length=200)


class Notification(models.Model):
    EVENT_START = "start_5m"
    EVENT_END = "end_5m"
    EVENT_CHOICES = [
        (EVENT_START, "5 minutes before start"),
        (EVENT_END, "5 minutes before end"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    task = models.ForeignKey(
        "Task",
        on_delete=models.CASCADE,
        related_name="notifications",
        null=True,
        blank=True,
    )
    event_type = models.CharField(max_length=20, choices=EVENT_CHOICES, blank=True)
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    sent_telegram = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["task", "event_type"],
                condition=models.Q(task__isnull=False) & ~models.Q(event_type=""),
                name="unique_task_notification_event",
            )
        ]

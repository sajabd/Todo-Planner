import calendar
from datetime import datetime, timedelta
from django.contrib.contenttypes.models import ContentType
from django.db import IntegrityError, transaction
from django.utils import timezone

from task_management.models import BasicTask, PeriodicRule, Task


GENERATION_WINDOWS = {
    PeriodicRule.Frequency.DAILY: timedelta(days=1),
    PeriodicRule.Frequency.WEEKLY: timedelta(days=7),
    PeriodicRule.Frequency.MONTHLY: timedelta(days=7),
    PeriodicRule.Frequency.YEARLY: timedelta(days=14),
}


def _make_aware_dt(target_date, time_of_day, tz):
    naive = datetime.combine(target_date, time_of_day)
    return timezone.make_aware(naive, tz)


def _clamp_day(year: int, month: int, day: int) -> int:
    max_day = calendar.monthrange(year, month)[1]
    return min(day, max_day)


def get_next_occurrence(rule: PeriodicRule, after_dt: datetime) -> datetime:
    tz = timezone.get_current_timezone()
    local_after = timezone.localtime(after_dt, tz)
    base_date = local_after.date()

    if rule.frequency == PeriodicRule.Frequency.DAILY:
        candidate = _make_aware_dt(base_date, rule.time_of_day, tz)
        if candidate <= local_after:
            candidate = _make_aware_dt(base_date + timedelta(days=1), rule.time_of_day, tz)
        return candidate

    if rule.frequency == PeriodicRule.Frequency.WEEKLY:
        days_ahead = (rule.weekday - base_date.weekday()) % 7
        target_date = base_date + timedelta(days=days_ahead)
        candidate = _make_aware_dt(target_date, rule.time_of_day, tz)
        if candidate <= local_after:
            candidate = _make_aware_dt(target_date + timedelta(days=7), rule.time_of_day, tz)
        return candidate

    if rule.frequency == PeriodicRule.Frequency.MONTHLY:
        year, month = base_date.year, base_date.month
        day = _clamp_day(year, month, rule.day_of_month)
        candidate = _make_aware_dt(datetime(year, month, day).date(), rule.time_of_day, tz)
        if candidate <= local_after:
            if month == 12:
                year += 1
                month = 1
            else:
                month += 1
            day = _clamp_day(year, month, rule.day_of_month)
            candidate = _make_aware_dt(datetime(year, month, day).date(), rule.time_of_day, tz)
        return candidate

    if rule.frequency == PeriodicRule.Frequency.YEARLY:
        year = base_date.year
        day = _clamp_day(year, rule.month, rule.day_of_month)
        candidate = _make_aware_dt(datetime(year, rule.month, day).date(), rule.time_of_day, tz)
        if candidate <= local_after:
            year += 1
            day = _clamp_day(year, rule.month, rule.day_of_month)
            candidate = _make_aware_dt(datetime(year, rule.month, day).date(), rule.time_of_day, tz)
        return candidate

    raise ValueError(f"Unsupported frequency: {rule.frequency}")


def _clone_basic_task(template: BasicTask) -> BasicTask:
    cloned = BasicTask.objects.create(
        user=template.user,
        title=template.title,
        description=template.description,
    )
    category_ids = list(template.category.values_list("id", flat=True))
    if category_ids:
        cloned.category.set(category_ids)
    plan_ids = list(template.plan.values_list("id", flat=True))
    if plan_ids:
        cloned.plan.set(plan_ids)
    return cloned


def instantiate_periodic_task(rule: PeriodicRule, occurrence_dt: datetime) -> Task | None:
    rule_ct = ContentType.objects.get_for_model(PeriodicRule)
    end_dt = occurrence_dt + rule.duration if rule.duration else None

    try:
        with transaction.atomic():
            if Task.objects.filter(
                content_type=rule_ct,
                object_id=rule.id,
                occurrence_date=occurrence_dt,
            ).exists():
                return None

            cloned_info = _clone_basic_task(rule.task_info)
            return Task.objects.create(
                task_info=cloned_info,
                status=Task.Status.PLANNED,
                start_time=occurrence_dt,
                end_time=end_dt,
                occurrence_date=occurrence_dt,
                content_type=rule_ct,
                object_id=rule.id,
            )
    except IntegrityError:
        return None


def sync_rule_upcoming_tasks(rule: PeriodicRule, now: datetime | None = None) -> int:
    if not rule.is_active:
        return 0

    now = now or timezone.now()
    rule_ct = ContentType.objects.get_for_model(PeriodicRule)
    window = GENERATION_WINDOWS.get(rule.frequency, timedelta(days=1))
    horizon = now + window
    created_count = 0

    last_task = (
        Task.objects.filter(
            content_type=rule_ct,
            object_id=rule.id,
            occurrence_date__isnull=False,
        )
        .order_by("-occurrence_date")
        .first()
    )

    if last_task and last_task.occurrence_date:
        cursor = max(last_task.occurrence_date, now - timedelta(minutes=1))
    else:
        cursor = max(now, rule.created_at)

    next_occ = get_next_occurrence(rule, cursor)
    while next_occ <= horizon:
        created = instantiate_periodic_task(rule, next_occ)
        if created is not None:
            created_count += 1
        next_occ = get_next_occurrence(rule, next_occ)

    return created_count


def generate_due_periodic_tasks(now: datetime | None = None) -> int:
    now = now or timezone.now()
    created_count = 0

    active_rules = (
        PeriodicRule.objects.filter(is_active=True)
        .select_related("task_info", "task_info__user")
        .prefetch_related("task_info__category", "task_info__plan")
    )

    for rule in active_rules:
        created_count += sync_rule_upcoming_tasks(rule, now=now)

    return created_count

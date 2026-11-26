import calendar
from collections import deque
from django.core.exceptions import ValidationError


def validate_single_trigger_match(match_title, match_category):
    has_title = bool((match_title or "").strip())
    has_category = match_category is not None

    if has_title and has_category:
        raise ValidationError(
            "You can set either match_title or match_category, not both."
        )
    if not has_title and not has_category:
        raise ValidationError(
            "Either match_title or match_category must be provided."
        )


def _get_category_ids(basic_task):
    if basic_task is None:
        return set()
    if basic_task.pk is None:
        return set(getattr(basic_task, "_candidate_category_ids", ()) or ())
    return set(basic_task.category.values_list("id", flat=True))


def rule_triggers_rule(producer, consumer) -> bool:
    """producer could trigger consumer?"""
    if not consumer.is_active:
        return False
    if consumer.trigger_event != "created":
        return False

    produced_info = getattr(producer, "task_info", None)
    if produced_info is None:
        return False

    if consumer.match_title:
        return (produced_info.title or "").strip().lower() == (
            consumer.match_title or ""
        ).strip().lower()

    if consumer.match_category_id:
        cat_ids = _get_category_ids(produced_info)
        return consumer.match_category_id in cat_ids

    return False


def has_created_rule_cycle(candidate_rule, user_rules) -> bool:
    """
    Checks if adding the candidate_rule makes a loop.
    """
    if not candidate_rule.is_active or candidate_rule.trigger_event != "created":
        return False

    active_created_rules = [
        r
        for r in user_rules
        if r.is_active
        and r.trigger_event == "created"
        and (candidate_rule.pk is None or r.pk != candidate_rule.pk)
    ]
    active_created_rules.append(candidate_rule)

    queue = deque([candidate_rule])
    visited = set()

    while queue:
        current = queue.popleft()

        for nxt in active_created_rules:
            if not rule_triggers_rule(current, nxt):
                continue

            if candidate_rule.pk is not None and nxt.pk == candidate_rule.pk:
                return True
            if candidate_rule.pk is None and nxt is candidate_rule:
                return True

            nxt_key = nxt.pk if nxt.pk is not None else id(nxt)
            if nxt_key not in visited:
                visited.add(nxt_key)
                queue.append(nxt)

    return False


def validate_periodic_rule_fields(frequency, month=None, day_of_month=None, weekday=None):
    errors = {}

    if frequency == "daily":
        if month is not None:
            errors["month"] = "Month must be null for daily rules."
        if day_of_month is not None:
            errors["day_of_month"] = "Day of month must be null for daily rules."
        if weekday is not None:
            errors["weekday"] = "Weekday must be null for daily rules."

    elif frequency == "weekly":
        if weekday is None:
            errors["weekday"] = "Weekday is required for weekly rules."
        elif not (0 <= weekday <= 6):
            errors["weekday"] = "Weekday must be between 0 (Monday) and 6 (Sunday)."
        if month is not None:
            errors["month"] = "Month must be null for weekly rules."
        if day_of_month is not None:
            errors["day_of_month"] = "Day of month must be null for weekly rules."

    elif frequency == "monthly":
        if day_of_month is None:
            errors["day_of_month"] = "Day of month is required for monthly rules."
        elif not (1 <= day_of_month <= 31):
            errors["day_of_month"] = "Day of month must be between 1 and 31."
        if month is not None:
            errors["month"] = "Month must be null for monthly rules."
        if weekday is not None:
            errors["weekday"] = "Weekday must be null for monthly rules."

    elif frequency == "yearly":
        if month is None:
            errors["month"] = "Month is required for yearly rules."
        elif not (1 <= month <= 12):
            errors["month"] = "Month must be between 1 and 12."

        if day_of_month is None:
            errors["day_of_month"] = "Day of month is required for yearly rules."
        elif not (1 <= day_of_month <= 31):
            errors["day_of_month"] = "Day of month must be between 1 and 31."

        if month and day_of_month and (1 <= month <= 12):
            max_day = calendar.monthrange(2024, month)[1]
            if day_of_month > max_day:
                errors["day_of_month"] = f"Invalid day {day_of_month} for month {month}."

        if weekday is not None:
            errors["weekday"] = "Weekday must be null for yearly rules."

    if errors:
        raise ValidationError(errors)

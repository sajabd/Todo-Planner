from django.db import transaction
from django.utils import timezone


def get_task_owner_id(task):
    info = getattr(task, "task_info", None)
    if info is not None and getattr(info, "user", None):
        return info.user.id
    return getattr(task, "user.id", None)


def rule_matches_task(rule, task) -> bool:
    if not rule.is_active:
        return False

    info = getattr(task, "task_info", None)
    if info is None:
        return False

    if rule.match_title:
        return (info.title or "").strip().lower() == (
            rule.match_title or ""
        ).strip().lower()

    if rule.match_category_id:
        cat_ids = set(info.category.values_list("id", flat=True))
        return rule.match_category_id in cat_ids

    return False


class AutomationService:
    def __init__(self, task_model, basic_task_model, rule_model, max_depth=10):
        self.task_model = task_model
        self.basic_task_model = basic_task_model
        self.rule_model = rule_model
        self.max_depth = max_depth

    def handle_event(self, task, event: str, visited_rule_ids=None, depth=0):
        if depth >= self.max_depth:
            return []

        owner = get_task_owner_id(task)
        if not owner:
            return []

        visited = set(visited_rule_ids or ())

        rules = (
            self.rule_model.objects.filter(
                is_active=True,
                trigger_event=event,
                task_info__user=owner,
            )
            .select_related("task_info", "match_category")
            .prefetch_related("task_info__category", "task_info__plan")
            .order_by("id")
        )

        created_tasks = []

        for rule in rules:
            if rule.pk in visited:
                continue
            if not rule_matches_task(rule, task):
                continue

            next_visited = visited | {rule.pk}
            new_task = self._create_task_for_rule(rule, owner)
            created_tasks.append(new_task)

            # فقط قوانین created زنجیره خودکار را ادامه می‌دهند
            # if event == "created":
            #     chained = self.handle_event(
            #         new_task,
            #         event="created",
            #         visited_rule_ids=next_visited,
            #         depth=depth + 1,
            #     )
            #     created_tasks.extend(chained)

        return created_tasks

    def _create_task_for_rule(self, rule, owner_id):
        source_info = rule.task_info

        with transaction.atomic():
            new_info = self.basic_task_model.objects.create(
                user_id=owner_id,
                title=source_info.title,
                description=source_info.description,
            )

            source_categories = list(source_info.category.all())
            if source_categories:
                new_info.category.set(source_categories)

            source_plans = list(source_info.plan.all())
            if source_plans:
                new_info.plan.set(source_plans)

            # The generated task starts at the moment the trigger fires. Its
            # end time extends from the start by the configured duration/delay.
            start_time = timezone.now()
            end_time = (
                start_time + rule.schedule_delay if rule.schedule_delay else None
            )

            new_task = self.task_model.objects.create(
                task_info=new_info,
                status="planned",
                start_time=start_time,
                end_time=end_time,
                rule=rule,
            )

        return new_task
        
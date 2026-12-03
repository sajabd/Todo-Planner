from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework import permissions, viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

User = get_user_model()

from .models import (
    Category,
    BasicTask,
    Task,
    Notification,
    AutomaticRule,
    PeriodicRule,
)

from .serializers import (
    CategorySerializer,
    TaskSerializer,
    NotificationSerializer,
    AutomaticRuleSerializer,
    PeriodicRuleSerializer,
)

from .services.rule_validation import has_created_rule_cycle
from .services.periodic_service import sync_rule_upcoming_tasks


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Category.objects.filter(
            user=self.request.user
        ).order_by("name")

    def perform_create(self, serializer):
        return serializer.save(user=self.request.user)


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Task.objects.filter(task_info__user=self.request.user)
            .select_related("task_info")
            .prefetch_related("task_info__category", "task_info__plan")
            .order_by("-start_time", "-created_at")
        )


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Notification.objects.filter(user=request.user)
        return Response(NotificationSerializer(qs, many=True).data)


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        notif = Notification.objects.filter(user=request.user, pk=pk).first()
        if not notif:
            return Response(status=status.HTTP_404_NOT_FOUND)
        notif.is_read = True
        notif.save(update_fields=["is_read"])
        return Response({"status": "ok"})


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(
            is_read=True
        )
        return Response({"status": "ok"})


class AutomaticRuleViewSet(viewsets.ModelViewSet):
    serializer_class = AutomaticRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            AutomaticRule.objects.filter(task_info__user=self.request.user)
            .select_related("task_info", "task_info__user", "match_category")
            .prefetch_related("task_info__category", "task_info__plan")
            .order_by("-created_at", "-id")
        )

    def _build_candidate(self, serializer, instance=None):
        data = dict(serializer.validated_data)
        raw_info = data.get("task_info")

        if isinstance(raw_info, dict):
            info_copy = dict(raw_info)
            raw_categories = info_copy.pop("category", None)
            info_copy.setdefault("user", self.request.user)

            if instance and instance.task_info:
                bt = BasicTask(
                    pk=instance.task_info.pk,
                    user=instance.task_info.user,
                    title=info_copy.get("title", instance.task_info.title),
                    description=info_copy.get("description", instance.task_info.description),
                    plan=info_copy.get(
                        "plan",
                        list(instance.task_info.plan.all()),
                    ),
                )
                if raw_categories is not None:
                    cat_ids = {
                        c.pk if hasattr(c, "pk") else int(c) for c in raw_categories
                    }
                else:
                    cat_ids = set(instance.task_info.category.values_list("id", flat=True))
            else:
                bt = BasicTask(**info_copy)
                cat_ids = {
                    c.pk if hasattr(c, "pk") else int(c)
                    for c in (raw_categories or [])
                }

            bt._candidate_category_ids = cat_ids
            data["task_info"] = bt

        if instance is not None:
            return AutomaticRule(
                pk=instance.pk,
                task_info=data.get("task_info", instance.task_info),
                trigger_event=data.get("trigger_event", instance.trigger_event),
                match_category=data.get("match_category", instance.match_category),
                match_title=data.get("match_title", instance.match_title),
                schedule_delay=data.get("schedule_delay", instance.schedule_delay),
                is_active=data.get("is_active", instance.is_active),
            )
        return AutomaticRule(**data)

    def _validate_no_cycle(self, serializer, instance=None):
        with transaction.atomic():
            User.objects.select_for_update().filter(pk=self.request.user.pk).first()

            user_rules = list(
                AutomaticRule.objects.filter(task_info__user=self.request.user)
                .select_related("task_info", "match_category")
                .prefetch_related("task_info__category")
            )

            candidate = self._build_candidate(serializer, instance=instance)

            if has_created_rule_cycle(candidate, user_rules):
                raise DRFValidationError(
                    {
                        "non_field_errors": [
                            "This rule creates a circular trigger chain (cycle) among 'created' rules."
                        ]
                    }
                )

            try:
                candidate.full_clean(exclude=["id", "task_info"])
            except DjangoValidationError as exc:
                raise DRFValidationError(exc.message_dict or exc.messages)

            return serializer.save()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rule = self._validate_no_cycle(serializer, instance=None)
        output_serializer = self.get_serializer(rule)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        rule = self._validate_no_cycle(serializer, instance=instance)
        output_serializer = self.get_serializer(rule)
        return Response(output_serializer.data, status=status.HTTP_200_OK)


class PeriodicRuleViewSet(viewsets.ModelViewSet):
    serializer_class = PeriodicRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            PeriodicRule.objects.filter(task_info__user=self.request.user)
            .select_related("task_info", "task_info__user")
            .prefetch_related("task_info__category", "task_info__plan")
            .order_by("-created_at", "-id")
        )

    def perform_create(self, serializer):
        rule = serializer.save()
        if rule.is_active:
            transaction.on_commit(lambda: sync_rule_upcoming_tasks(rule))

    def perform_update(self, serializer):
        rule = serializer.save()
        if rule.is_active:
            transaction.on_commit(lambda: sync_rule_upcoming_tasks(rule))

from django.utils import timezone
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import (
    BasicTask,
    Task,
    Category,
    Notification,
    AutomaticRule,
    PeriodicRule,
    FocusSession,
)

from .services.rule_validation import (
    validate_single_trigger_match,
    validate_periodic_rule_fields,
)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "is_read", "created_at"]


class FocusSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FocusSession
        fields = [
            "id",
            "total_periods",
            "period_number",
            "period_state",
            "time",
            "focus_minutes",
            "break_minutes",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]

    def validate(self, attrs):
        instance = self.instance
        total_periods = attrs.get(
            "total_periods",
            getattr(instance, "total_periods", 4),
        )
        period_number = attrs.get(
            "period_number",
            getattr(instance, "period_number", 1),
        )

        if total_periods < 1:
            raise serializers.ValidationError(
                {"total_periods": "There must be at least one period."}
            )
        if period_number < 1 or period_number > total_periods:
            raise serializers.ValidationError(
                {"period_number": "Period number must be within total periods."}
            )

        return attrs


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'
        read_only_fields = ["id", "user"]


class BasicTaskSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        many=True,
        required=False,
        allow_empty=True,
    )

    class Meta:
        model = BasicTask
        fields = [
            "id",
            "title",
            "description",
            "category",
            "plan",
        ]
        read_only_fields = ["id"]

    def to_internal_value(self, data):
        if isinstance(data, dict):
            data = data.copy()
            if "category" in data:
                cat_val = data["category"]
                if cat_val is None or cat_val == "":
                    data["category"] = []
                elif not isinstance(cat_val, list):
                    data["category"] = [cat_val]
            if "plan" in data:
                plan_val = data["plan"]
                if plan_val is None or plan_val == "":
                    data["plan"] = []
                elif not isinstance(plan_val, list):
                    data["plan"] = [plan_val]
        return super().to_internal_value(data)

    def validate_category(self, categories):
        request = self.context.get("request")
        if request and categories:
            for cat in categories:
                if cat.user != request.user:
                    raise serializers.ValidationError(
                        "You cannot use another user's category."
                    )
        return categories

    def validate_plan(self, plans):
        request = self.context.get("request")
        if request and plans:
            for plan in plans:
                if plan.user != request.user:
                    raise serializers.ValidationError(
                        "You cannot use another user's plan."
                    )
        return plans


class TaskSerializer(serializers.ModelSerializer):
    task_info = BasicTaskSerializer()

    class Meta:
        model = Task
        fields = [
            "id",
            "task_info",
            "status",
            "start_time",
            "end_time",
            "completed_at",
            "actual_duration",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        start_time = attrs.get(
            "start_time",
            getattr(self.instance, "start_time", None),
        )
        end_time = attrs.get(
            "end_time",
            getattr(self.instance, "end_time", None),
        )

        if start_time and end_time and end_time < start_time:
            raise serializers.ValidationError({
                "end_time": "End time must be after or equal to start time."
            })

        return attrs

    def create(self, validated_data):
        task_info_data = validated_data.pop("task_info")
        categories = task_info_data.pop("category", [])
        plans = task_info_data.pop("plan", [])
        request = self.context.get("request")
        user = request.user if request else None

        basic_task = BasicTask.objects.create(user=user, **task_info_data)
        if categories:
            basic_task.category.set(categories)
        if plans:
            basic_task.plan.set(plans)

        validated_data["task_info"] = basic_task
        validated_data["content_type"] = None
        validated_data["object_id"] = None

        if validated_data.get("status") == Task.Status.COMPLETED:
            validated_data.setdefault("completed_at", timezone.now())

        return super().create(validated_data)

    def update(self, instance, validated_data):
        task_info_data = validated_data.pop("task_info", None)
        if task_info_data and instance.task_info:
            categories = task_info_data.pop("category", None)
            plans = task_info_data.pop("plan", None)
            for attr, value in task_info_data.items():
                setattr(instance.task_info, attr, value)
            instance.task_info.save()
            if categories is not None:
                instance.task_info.category.set(categories)
            if plans is not None:
                instance.task_info.plan.set(plans)

        if (
            validated_data.get("status") == Task.Status.COMPLETED
            and instance.status != Task.Status.COMPLETED
        ):
            validated_data.setdefault("completed_at", timezone.now())

        elif (
            validated_data.get("status") == Task.Status.PLANNED
            and instance.status == Task.Status.COMPLETED
        ):
            validated_data.setdefault("completed_at", None)
            validated_data.setdefault("actual_duration", None)

        return super().update(instance, validated_data)


class AutomaticRuleSerializer(serializers.ModelSerializer):
    task_info = BasicTaskSerializer()
    match_category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = AutomaticRule
        fields = [
            "id",
            "task_info",
            "trigger_event",
            "match_category",
            "match_title",
            "schedule_delay",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user and request.user.is_authenticated:
            self.fields["match_category"].queryset = Category.objects.filter(
                user=request.user
            )

    def to_internal_value(self, data):
        if isinstance(data, dict) and isinstance(data.get("task_info"), (int, str)):
            request = self.context.get("request")
            qs = BasicTask.objects.all()
            if request and request.user and request.user.is_authenticated:
                qs = qs.filter(user=request.user)
            bt = qs.filter(pk=data["task_info"]).first()
            if not bt:
                raise serializers.ValidationError({"task_info": ["Invalid BasicTask id."]})
            data = data.copy()
            data["task_info"] = {
                "id": bt.id,
                "title": bt.title,
                "description": bt.description,
                "category": list(bt.category.values_list("id", flat=True)),
                "plan": list(bt.plan.values_list("id", flat=True)),
            }
        return super().to_internal_value(data)

    def validate(self, attrs):
        instance = self.instance

        match_title = (
            attrs["match_title"]
            if "match_title" in attrs
            else getattr(instance, "match_title", None)
        )
        match_category = (
            attrs["match_category"]
            if "match_category" in attrs
            else getattr(instance, "match_category", None)
        )

        if isinstance(match_title, str):
            match_title = match_title.strip() or None
            if "match_title" in attrs:
                attrs["match_title"] = match_title

        try:
            validate_single_trigger_match(match_title, match_category)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"non_field_errors": exc.messages})

        return attrs

    def create(self, validated_data):
        task_info_data = dict(validated_data.pop("task_info"))
        categories = task_info_data.pop("category", [])
        plans = task_info_data.pop("plan", [])
        request = self.context.get("request")
        user = request.user if request else None

        basic_task = BasicTask.objects.create(user=user, **task_info_data)
        if categories:
            basic_task.category.set(categories)
        if plans:
            basic_task.plan.set(plans)

        validated_data["task_info"] = basic_task
        return super().create(validated_data)

    def update(self, instance, validated_data):
        task_info_data = validated_data.pop("task_info", None)
        if task_info_data:
            info_dict = dict(task_info_data)
            categories = info_dict.pop("category", None)
            plans = info_dict.pop("plan", None)
            if instance.task_info:
                for attr, value in info_dict.items():
                    setattr(instance.task_info, attr, value)
                instance.task_info.save()
                if categories is not None:
                    instance.task_info.category.set(categories)
                if plans is not None:
                    instance.task_info.plan.set(plans)
            else:
                request = self.context.get("request")
                user = request.user if request else instance.task_info.user
                basic_task = BasicTask.objects.create(user=user, **info_dict)
                if categories is not None:
                    basic_task.category.set(categories)
                if plans is not None:
                    basic_task.plan.set(plans)
                validated_data["task_info"] = basic_task

        return super().update(instance, validated_data)


class PeriodicRuleSerializer(serializers.ModelSerializer):
    task_info = BasicTaskSerializer()

    class Meta:
        model = PeriodicRule
        fields = [
            "id",
            "task_info",
            "frequency",
            "time_of_day",
            "month",
            "day_of_month",
            "weekday",
            "duration",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        instance = self.instance
        frequency = attrs.get("frequency", getattr(instance, "frequency", None))
        month = attrs["month"] if "month" in attrs else getattr(instance, "month", None)
        day_of_month = (
            attrs["day_of_month"]
            if "day_of_month" in attrs
            else getattr(instance, "day_of_month", None)
        )
        weekday = (
            attrs["weekday"]
            if "weekday" in attrs
            else getattr(instance, "weekday", None)
        )
        duration = (
            attrs["duration"]
            if "duration" in attrs
            else getattr(instance, "duration", None)
        )

        if duration is not None and duration.total_seconds() < 0:
            raise serializers.ValidationError(
                {"duration": "Duration cannot be negative."}
            )

        try:
            validate_periodic_rule_fields(
                frequency=frequency,
                month=month,
                day_of_month=day_of_month,
                weekday=weekday,
            )
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict or exc.messages)

        return attrs

    def create(self, validated_data):
        task_info_data = dict(validated_data.pop("task_info"))
        categories = task_info_data.pop("category", [])
        plans = task_info_data.pop("plan", [])
        request = self.context.get("request")
        user = request.user if request else None

        basic_task = BasicTask.objects.create(user=user, **task_info_data)
        if categories:
            basic_task.category.set(categories)
        if plans:
            basic_task.plan.set(plans)

        validated_data["task_info"] = basic_task
        return super().create(validated_data)

    def update(self, instance, validated_data):
        task_info_data = validated_data.pop("task_info", None)
        if task_info_data and instance.task_info:
            info_dict = dict(task_info_data)
            categories = info_dict.pop("category", None)
            plans = info_dict.pop("plan", None)
            for attr, value in info_dict.items():
                setattr(instance.task_info, attr, value)
            instance.task_info.save()
            if categories is not None:
                instance.task_info.category.set(categories)
            if plans is not None:
                instance.task_info.plan.set(plans)

        return super().update(instance, validated_data)

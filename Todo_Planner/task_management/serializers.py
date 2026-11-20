from django.utils import timezone
from rest_framework import serializers

from planner.models import Plan
from .models import BasicTask, Task, Category, Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "is_read", "created_at"]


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
        if isinstance(data, dict) and "category" in data:
            data = data.copy()
            cat_val = data["category"]
            if cat_val is None or cat_val == "":
                data["category"] = []
            elif not isinstance(cat_val, list):
                data["category"] = [cat_val]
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

    def validate_plan(self, plan):
        request = self.context.get("request")
        if request and plan and plan.user != request.user:
            raise serializers.ValidationError(
                "You cannot use another user's plan."
            )
        return plan

    
class TaskSerializer(serializers.ModelSerializer):
    # Use BasicTaskSerializer so clients can provide BasicTask attributes directly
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
        request = self.context.get("request")
        user = request.user if request else None

        basic_task = BasicTask.objects.create(user=user, **task_info_data)
        if categories:
            basic_task.category.set(categories)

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
            for attr, value in task_info_data.items():
                setattr(instance.task_info, attr, value)
            instance.task_info.save()
            if categories is not None:
                instance.task_info.category.set(categories)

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
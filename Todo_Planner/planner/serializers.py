from rest_framework import serializers
from datetime import date, timedelta
from calendar import monthrange
from .models import Plan, Attachment
import calendar
import jdatetime



class PlanListSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField()

    class Meta:
        model = Plan
        fields = ['id', 'user', 'title', 'plan_type', 'status', 'priority']


class AttachmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attachment
        fields = ['id', 'file', 'media_type', 'original_name', 'caption', "uploaded_at",]
        read_only_fields = ["id", "uploaded_at",]

    def validate(self, attrs):
        uploaded_file = attrs.get("file")

        if uploaded_file and not attrs.get("original_name"):
            attrs["original_name"] = uploaded_file.name

        return attrs


class PlanCreateSerializer(serializers.ModelSerializer):
    attachments = AttachmentSerializer(many=True, read_only=True)
    year = serializers.IntegerField(min_value=1300, max_value=1500, required=False)
    month = serializers.IntegerField(min_value=1, max_value=12, required=False)

    class Meta:
        model = Plan
        fields = [
            "user",
            "title",
            "description",
            "plan_type",
            "status",
            "priority",
            "start_date",
            "year",
            "month",
            "attachments",
        ]
        read_only_fields = ["user"]

    def validate(self, attrs):
        plan_type = attrs.get("plan_type")
        year = attrs.pop("year", None)
        month = attrs.pop("month", None)
        start_date = attrs.get("start_date")

        if plan_type == Plan.PlanType.YEARLY:
            if year is None:
                raise serializers.ValidationError({"year": "This field is required for yearly plans."})

            j_start = jdatetime.date(year, 1, 1)
            last_day = 30 if jdatetime.date(year, 12, 1).isleap() else 29
            j_end = jdatetime.date(year, 12, last_day)

            attrs["start_date"] = j_start.togregorian()
            attrs["end_date"] = j_end.togregorian()

        elif plan_type == Plan.PlanType.MONTHLY:
            if year is None:
                raise serializers.ValidationError({"year": "This field is required for monthly plans."})
            if month is None:
                raise serializers.ValidationError({"month": "This field is required for monthly plans."})

            j_start = jdatetime.date(year, month, 1)
            if month <= 6:
                last_day = 31
            elif month <= 11:
                last_day = 30
            else:
                last_day = 30 if jdatetime.date(year, 12, 1).isleap() else 29

            j_end = jdatetime.date(year, month, last_day)
            attrs["start_date"] = j_start.togregorian()
            attrs["end_date"] = j_end.togregorian()

        elif plan_type == Plan.PlanType.WEEKLY:
            if start_date is None:
                raise serializers.ValidationError({"start_date": "This field is required for weekly plans."})

            # در تقویم شمسی، شروع هفته شنبه است (در پایتون weekday شنبه = 5 است اگر بدون تبدیل باشد)
            j_date = jdatetime.date.fromgregorian(date=start_date)
            # j_date.weekday(): در jdatetime شنبه معمولاً 0 است
            j_week_start = j_date - jdatetime.timedelta(days=j_date.weekday())
            j_week_end = j_week_start + jdatetime.timedelta(days=6)

            attrs["start_date"] = j_week_start.togregorian()
            attrs["end_date"] = j_week_end.togregorian()

        return super().validate(attrs)

class PlanDetailSerializer(serializers.ModelSerializer):
    attachments = AttachmentSerializer(many=True, read_only=True)
    user = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Plan
        fields = ['id', 'user', 'title', 'description', 'plan_type', 'start_date', 'end_date', 'status', 'priority', 'attachments',
                  "created_at", "updated_at",]
        depth = 1
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']

from rest_framework import serializers
from datetime import date, timedelta
from calendar import monthrange
from .models import Plan, Attachment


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
    attachments = AttachmentSerializer(many=True, read_only = True)
    year = serializers.IntegerField(min_value=date.today().year, required=False)
    month = serializers.IntegerField(min_value=1, max_value=12, required=False)

    class Meta:
        model = Plan
        fields = ['user', 'title', 'description', 'plan_type', 'status', 'priority', 'start_date', 'year', 'month', 'attachments']

        read_only_fields = ['user',]

    def validate(self, attrs):
        plan_type = attrs.get('plan_type')

        year = attrs.pop("year", None)
        month = attrs.pop("month", None)
        start_date = attrs.get("start_date")

        if plan_type == Plan.PlanType.YEARLY:
            if year == None:
                raise serializers.ValidationError({"year": "This field is required for yearly plans."})
            
            attrs['start_date'] = date(year, 1, 1)
            attrs['end_date'] = date(year, 12, 31)

        elif plan_type == Plan.PlanType.MONTHLY:
            if year is None:
                raise serializers.ValidationError({"year": "This field is required for monthly plans."})

            if month is None:
                raise serializers.ValidationError({"month": "This field is required for monthly plans."})

            last_day = monthrange(year, month)[1]

            attrs["start_date"] = date(year, month, 1)
            attrs["end_date"] = date(year, month, last_day)

        elif plan_type == Plan.PlanType.WEEKLY:
            if start_date is None:
                raise serializers.ValidationError({"start_date": "This field is required for weekly plans."})
            
            week_start = start_date - timedelta(days=start_date.weekday())

            attrs["start_date"] = week_start
            attrs["end_date"] = week_start + timedelta(days=6)
            

        return super().validate(attrs)

    def create(self, validated_data):
        attachments = validated_data.pop("attachments", [])
        plan = Plan.objects.create(**validated_data)

        for attachment in attachments:
            Attachment.objects.save(plan=plan, **attachment)

        return plan


class PlanDetailSerializer(serializers.ModelSerializer):
    attachments = AttachmentSerializer(many=True, read_only=True)
    user = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Plan
        fields = ['id', 'user', 'title', 'description', 'plan_type', 'start_date', 'end_date', 'status', 'priority', 'attachments', 
                  "created_at", "updated_at",]
        depth = 1
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']


class UserRegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=200)
    password = serializers.CharField(min_length=6)



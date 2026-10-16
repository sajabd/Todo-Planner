from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser, FormParser

from datetime import date, timedelta
from django.contrib.auth import authenticate
from django.contrib.auth.models import User

from django.shortcuts import get_object_or_404

from .models import Plan, Attachment
from .serializers import PlanListSerializer, PlanDetailSerializer, PlanCreateSerializer, AttachmentSerializer, UserRegisterSerializer


class PlanList(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        params = request.query_params
        plan_type = params.get("type")

        plans = Plan.objects.filter(user=request.user)

        if plan_type == Plan.PlanType.YEARLY:
            year = params.get("year")

            if not year:
                raise ValidationError({"year": "This parameter is required."})
            
            plans = plans.filter(plan_type=plan_type, start_date__year=year)


        elif plan_type == Plan.PlanType.MONTHLY:
            year = params.get("year")
            month = params.get("month")

            if not year or not month:
                raise ValidationError({"detail": "Both year and month are required."})
            
            plans = plans.filter(plan_type=plan_type, start_date__year=year, start_date__month = month)

        elif plan_type == Plan.PlanType.WEEKLY:
            raw_date = params.get("start_date")

            if not raw_date:
                raise ValidationError({"start_date": "This parameter is required."})
            
            try:
                selected_date = date.fromisoformat(raw_date)
            except (ValueError, TypeError):
                raise ValidationError({"start_date": "Use YYYY-MM-DD format."})

            week_start = selected_date - timedelta(days=selected_date.weekday())
            week_end = week_start + timedelta(days=6)

            plans = plans.filter(plan_type=Plan.PlanType.WEEKLY, start_date__lte=week_end, end_date__gte=week_end)
            
        else:
            raise ValidationError({
                "type": "Choose yearly, monthly, or weekly."
            })

        serializer = PlanListSerializer(plans, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = PlanCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        plan = serializer.save(user=request.user)

        return Response(PlanDetailSerializer(plan).data, status=status.HTTP_201_CREATED,)
    

class PlanDetail(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        return get_object_or_404(
            Plan.objects.filter(user=request.user),
            pk=pk,
        )

    def get(self, request, id):
        plan = self.get_object(request, id)
        serializer = PlanDetailSerializer(plan)
        return Response(serializer.data)

    def put(self, request, id):
        plan = self.get_object(request, id)

        serializer = PlanDetailSerializer(plan, data=request.data,)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, id):
        plan = self.get_object(request, id)
        plan.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)
    

class AttachmentListCreate(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, plan_id):
        plan = get_object_or_404(Plan, pk=plan_id, user=request.user,)

        serializer = AttachmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data.get("file")

        original_name = serializer.validated_data.get("original_name")
        if not original_name and uploaded_file:
            serializer.validated_data["original_name"] = uploaded_file.name

        attachment = serializer.save(plan=plan)

        return Response(
            AttachmentSerializer(attachment).data,
            status=status.HTTP_201_CREATED,
        )


class AttachmentDetail(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        return get_object_or_404(
            Attachment.objects.filter(plan__user=request.user),
            pk=pk,
        )

    def delete(self, request, pk):
        attachment = self.get_object(request, pk)
        attachment.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)


class UserRegister(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        password = data.pop("password")

        User.objects.create_user(password=password, **data)

        return Response({"detail": "User registered successfully."}, status=status.HTTP_201_CREATED)



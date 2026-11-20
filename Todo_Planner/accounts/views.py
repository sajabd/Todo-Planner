from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status
from django.contrib.auth import get_user_model
from django.db import IntegrityError
from .serializers import UserUpdateSerializer
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated


User = get_user_model()

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        telegram_chat_id = request.data.get("telegram_chat_id") or ""

        if not username or not password:
            return Response(
                {"detail": "نام کاربری و رمز عبور الزامی است."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(username__iexact=username).exists():
            return Response(
                {"username": ["این نام کاربری قبلاً ثبت شده است."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.create_user(username=username, password=password, telegram_chat_id=telegram_chat_id)
        except IntegrityError:
            return Response(
                {"username": ["این نام کاربری قبلاً ثبت شده است."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"id": user.id, "username": user.username},
            status=status.HTTP_201_CREATED,
        )


class CurrentUserUpdateView(generics.RetrieveUpdateAPIView):
    serializer_class = UserUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user
    
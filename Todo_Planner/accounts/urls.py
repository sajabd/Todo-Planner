from . import views
from django.urls import path


urlpatterns = [
    path('register/', views.RegisterView.as_view()),
    path("me/", views.CurrentUserUpdateView.as_view(), name="current-user-update"),
]


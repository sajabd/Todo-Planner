from django.urls import path
from . import views


urlpatterns = [
    path('', views.PlanList.as_view()),
    path('<int:id>/', views.PlanDetail.as_view()),
    path("<int:plan_id>/attachments/", views.AttachmentListCreate.as_view()),
    path("attachments/<int:pk>/", views.AttachmentDetail.as_view()),
]
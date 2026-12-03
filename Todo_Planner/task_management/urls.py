from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AutomaticRuleViewSet,
    PeriodicRuleViewSet,
    CategoryViewSet,
    TaskViewSet,
    TaskFocusView,
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationMarkReadView,
)

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"automatic-rules", AutomaticRuleViewSet, basename="automatic-rule")
router.register(r"periodic-rules", PeriodicRuleViewSet, basename="periodic-rule")
router.register(r"", TaskViewSet, basename="task")

urlpatterns = [
    path("<int:task_id>/focus/", TaskFocusView.as_view()),
    path("notifications/", NotificationListView.as_view()),
    path("notifications/<int:pk>/read/", NotificationMarkReadView.as_view()),
    path("notifications/read-all/", NotificationMarkAllReadView.as_view()),
    path("", include(router.urls)),
]

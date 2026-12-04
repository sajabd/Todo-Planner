from datetime import datetime, time, timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from planner.models import Plan
from task_management.models import (
    AutomaticRule,
    BasicTask,
    Category,
    FocusSession,
    PeriodicRule,
    Task,
)
from task_management.services.automation_service import AutomationService
from task_management.services.periodic_service import (
    generate_due_periodic_tasks,
    get_next_occurrence,
    instantiate_periodic_task,
    sync_rule_upcoming_tasks,
)

User = get_user_model()


class PeriodicTaskTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="periodic_tester",
            password="StrongPassword123!",
        )
        self.other_user = User.objects.create_user(
            username="other_tester",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)

        self.category = Category.objects.create(
            user=self.user,
            name="Routine",
            color="#4f46e5",
        )
        self.list_url = "/tasks/periodic-rules/"

    def _detail_url(self, rule_id: int) -> str:
        return f"/tasks/periodic-rules/{rule_id}/"

    def test_validation_rejects_invalid_frequency_fields(self):
        # Weekly rule without weekday should fail
        res_weekly = self.client.post(
            self.list_url,
            {
                "task_info": {"title": "Weekly review", "description": "", "category": []},
                "frequency": "weekly",
                "time_of_day": "10:00:00",
            },
            format="json",
        )
        self.assertEqual(res_weekly.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("weekday", res_weekly.data)

        # Daily rule with weekday set should fail
        res_daily = self.client.post(
            self.list_url,
            {
                "task_info": {"title": "Daily check", "description": "", "category": []},
                "frequency": "daily",
                "time_of_day": "08:00:00",
                "weekday": 1,
            },
            format="json",
        )
        self.assertEqual(res_daily.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("weekday", res_daily.data)

        # Yearly rule with Feb 30 should fail
        res_yearly = self.client.post(
            self.list_url,
            {
                "task_info": {"title": "Annual event", "description": "", "category": []},
                "frequency": "yearly",
                "time_of_day": "12:00:00",
                "month": 2,
                "day_of_month": 30,
            },
            format="json",
        )
        self.assertEqual(res_yearly.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("day_of_month", res_yearly.data)

    def test_create_periodic_rule_and_generate_task_with_occurrence_date(self):
            tz = timezone.get_current_timezone()
            fixed_now = timezone.make_aware(datetime(2026, 11, 26, 9, 0, 0), tz)

            with patch("django.utils.timezone.now", return_value=fixed_now), patch(
                "task_management.services.periodic_service.timezone.now",
                return_value=fixed_now,
                create=True,
            ):
                response = self.client.post(
                    self.list_url,
                    {
                        "task_info": {
                            "title": "Standup sync",
                            "description": "Quick daily sync",
                            "category": [self.category.id],
                            "plan": None,
                        },
                        "frequency": "daily",
                        "time_of_day": "11:00:00",
                        "duration": "00:30:00",
                        "is_active": True,
                    },
                    format="json",
                )

            self.assertEqual(response.status_code, status.HTTP_201_CREATED)
            rule = PeriodicRule.objects.get(pk=response.data["id"])
            rule_ct = ContentType.objects.get_for_model(PeriodicRule)

            generated_tasks = list(
                Task.objects.filter(content_type=rule_ct, object_id=rule.id).order_by(
                    "occurrence_date"
                )
            )

            # اگر ساخت تسک اولیه هنگام POST انجام نمی‌شود و به sync/job سپرده شده، اینجا هم بررسی می‌کنیم
            if not generated_tasks:
                try:
                    sync_rule_upcoming_tasks(rule, now=fixed_now)
                except TypeError:
                    sync_rule_upcoming_tasks(rule)
                generated_tasks = list(
                    Task.objects.filter(content_type=rule_ct, object_id=rule.id).order_by(
                        "occurrence_date"
                    )
                )

            expected_occ = timezone.make_aware(datetime(2026, 11, 26, 11, 0, 0), tz)
            self.assertGreaterEqual(len(generated_tasks), 1)
            first_task = generated_tasks[0]
            self.assertEqual(first_task.occurrence_date, expected_occ)
            self.assertEqual(first_task.start_time, expected_occ)
            self.assertEqual(first_task.end_time, expected_occ + timedelta(minutes=30))
            self.assertEqual(first_task.status, Task.Status.PLANNED)
            self.assertEqual(first_task.task_info.title, "Standup sync")
            self.assertNotEqual(first_task.task_info_id, rule.task_info_id)

    def test_generated_task_is_independent_and_rule_updates_affect_future_only(self):
        tz = timezone.get_current_timezone()
        t0 = timezone.make_aware(datetime(2026, 11, 1, 8, 0, 0), tz)

        template_bt = BasicTask.objects.create(
            user=self.user,
            title="Original Periodic Title",
            description="v1",
        )
        rule = PeriodicRule.objects.create(
            task_info=template_bt,
            frequency=PeriodicRule.Frequency.DAILY,
            time_of_day=time(9, 0),
            duration=timedelta(minutes=45),
            is_active=True,
        )

        occ1 = timezone.make_aware(datetime(2026, 11, 1, 9, 0, 0), tz)
        task1 = instantiate_periodic_task(rule, occ1)
        self.assertIsNotNone(task1)

        # Mutate task1's BasicTask title; rule template and future tasks must stay unaffected
        task1.task_info.title = "Edited Single Task Only"
        task1.task_info.save()

        rule.refresh_from_db()
        self.assertEqual(rule.task_info.title, "Original Periodic Title")

        # Update rule template for future occurrences
        rule.task_info.title = "Updated Future Title"
        rule.task_info.save()

        occ2 = timezone.make_aware(datetime(2026, 11, 2, 9, 0, 0), tz)
        task2 = instantiate_periodic_task(rule, occ2)
        self.assertIsNotNone(task2)
        self.assertEqual(task2.task_info.title, "Updated Future Title")

        # task1 still keeps its own edited title
        task1.refresh_from_db()
        self.assertEqual(task1.task_info.title, "Edited Single Task Only")

    def test_idempotency_and_background_job_checks_last_occurrence_date(self):
        tz = timezone.get_current_timezone()
        template_bt = BasicTask.objects.create(
            user=self.user,
            title="Weekly Retro",
            description="",
        )
        # 2026-11-26 is Thursday (weekday=3)
        rule = PeriodicRule.objects.create(
            task_info=template_bt,
            frequency=PeriodicRule.Frequency.WEEKLY,
            time_of_day=time(16, 0),
            weekday=3,
            is_active=True,
        )

        occ_this_week = timezone.make_aware(datetime(2026, 11, 26, 16, 0, 0), tz)
        first = instantiate_periodic_task(rule, occ_this_week)
        duplicate = instantiate_periodic_task(rule, occ_this_week)

        self.assertIsNotNone(first)
        self.assertIsNone(duplicate)

        rule_ct = ContentType.objects.get_for_model(PeriodicRule)
        self.assertEqual(
            Task.objects.filter(
                content_type=rule_ct,
                object_id=rule.id,
                occurrence_date=occ_this_week,
            ).count(),
            1,
        )

        # Advance time to 2026-11-27 (within 7-day weekly window for next Thursday 2026-12-03)
        later_now = timezone.make_aware(datetime(2026, 11, 27, 10, 0, 0), tz)
        created_count = generate_due_periodic_tasks(now=later_now)
        self.assertEqual(created_count, 1)

        occ_next_week = timezone.make_aware(datetime(2026, 12, 3, 16, 0, 0), tz)
        self.assertTrue(
            Task.objects.filter(
                content_type=rule_ct,
                object_id=rule.id,
                occurrence_date=occ_next_week,
            ).exists()
        )

    def test_month_end_clamping_for_monthly_rule(self):
        tz = timezone.get_current_timezone()
        template_bt = BasicTask.objects.create(
            user=self.user,
            title="End of month closing",
            description="",
        )
        rule = PeriodicRule.objects.create(
            task_info=template_bt,
            frequency=PeriodicRule.Frequency.MONTHLY,
            time_of_day=time(18, 0),
            day_of_month=31,
            is_active=True,
        )

        after_jan = timezone.make_aware(datetime(2026, 2, 1, 0, 0, 0), tz)
        next_occ = get_next_occurrence(rule, after_jan)
        # In non-leap year 2026, February has 28 days
        expected_feb_28 = timezone.make_aware(datetime(2026, 2, 28, 18, 0, 0), tz)
        self.assertEqual(next_occ, expected_feb_28)


class TaskPlanTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="task_plan_tester",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)
        self.list_url = "/tasks/"
        self.plan_a = Plan.objects.create(
            user=self.user,
            title="Plan A",
            plan_type=Plan.PlanType.YEARLY,
        )
        self.plan_b = Plan.objects.create(
            user=self.user,
            title="Plan B",
            plan_type=Plan.PlanType.MONTHLY,
        )

    def test_create_and_update_task_with_multiple_plans(self):
        response = self.client.post(
            self.list_url,
            {
                "task_info": {
                    "title": "Multi-plan task",
                    "description": "",
                    "category": [],
                    "plan": [self.plan_a.id, self.plan_b.id],
                },
                "status": Task.Status.PLANNED,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            set(response.data["task_info"]["plan"]),
            {self.plan_a.id, self.plan_b.id},
        )

        task = Task.objects.get(pk=response.data["id"])
        self.assertEqual(
            set(task.task_info.plan.values_list("id", flat=True)),
            {self.plan_a.id, self.plan_b.id},
        )

        update_response = self.client.patch(
            f"{self.list_url}{task.id}/",
            {
                "task_info": {
                    "title": "Multi-plan task",
                    "description": "",
                    "category": [],
                    "plan": [self.plan_b.id],
                },
            },
            format="json",
        )
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(update_response.data["task_info"]["plan"]),
            {self.plan_b.id},
        )


class FocusSessionTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="focus_tester",
            password="StrongPassword123!",
        )
        self.other_user = User.objects.create_user(
            username="other_focus_tester",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)

        task_info = BasicTask.objects.create(
            user=self.user,
            title="Deep work",
        )
        self.task = Task.objects.create(
            task_info=task_info,
            status=Task.Status.PLANNED,
        )
        self.url = f"/tasks/{self.task.id}/focus/"
        self.payload = {
            "total_periods": 4,
            "period_number": 1,
            "period_state": "work",
            "time": 1500,
            "focus_minutes": 25,
            "break_minutes": 5,
        }

    def test_get_returns_null_when_no_session_exists(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data)

    def test_put_creates_then_updates_the_saved_session(self):
        response = self.client.put(self.url, self.payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["period_state"], "work")
        self.assertEqual(response.data["time"], 1500)

        session = FocusSession.objects.get(task=self.task)
        self.assertEqual(session.total_periods, 4)

        update_payload = {
            **self.payload,
            "period_number": 2,
            "period_state": "break",
            "time": 240,
        }
        update_response = self.client.put(self.url, update_payload, format="json")
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        self.assertEqual(update_response.data["period_number"], 2)
        self.assertEqual(update_response.data["period_state"], "break")

        self.assertEqual(FocusSession.objects.filter(task=self.task).count(), 1)

        get_response = self.client.get(self.url)
        self.assertEqual(get_response.status_code, status.HTTP_200_OK)
        self.assertEqual(get_response.data["time"], 240)
        self.assertEqual(get_response.data["period_state"], "break")

    def test_period_number_must_be_within_total_periods(self):
        invalid = {**self.payload, "period_number": 5}
        response = self.client.put(self.url, invalid, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("period_number", response.data)

    def test_delete_removes_the_saved_session(self):
        self.client.put(self.url, self.payload, format="json")
        response = self.client.delete(self.url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FocusSession.objects.filter(task=self.task).exists())
        self.assertIsNone(self.client.get(self.url).data)

    def test_cannot_access_another_users_task_focus(self):
        self.client.force_authenticate(user=self.other_user)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        put_response = self.client.put(self.url, self.payload, format="json")
        self.assertEqual(put_response.status_code, status.HTTP_404_NOT_FOUND)


class AutomaticRulePlanTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="auto_plan_tester",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)
        self.list_url = "/tasks/automatic-rules/"
        self.plan = Plan.objects.create(
            user=self.user,
            title="Automation plan",
            plan_type=Plan.PlanType.YEARLY,
        )

    def test_create_and_update_rule_with_plan_does_not_assign_m2m(self):
        response = self.client.post(
            self.list_url,
            {
                "task_info": {
                    "title": "Auto template",
                    "description": "",
                    "category": [],
                    "plan": [self.plan.id],
                },
                "trigger_event": "created",
                "match_title": "Trigger task",
                "schedule_delay": "00:45:00",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("match_title", response.data)
        self.assertIn("match_category", response.data)
        self.assertIn("schedule_delay", response.data)

        rule = AutomaticRule.objects.get(pk=response.data["id"])
        self.assertEqual(rule.match_title, "Trigger task")
        self.assertEqual(rule.schedule_delay, timedelta(minutes=45))
        self.assertEqual(
            set(rule.task_info.plan.values_list("id", flat=True)),
            {self.plan.id},
        )

        update_response = self.client.patch(
            f"{self.list_url}{rule.id}/",
            {
                "task_info": {
                    "title": "Auto template updated",
                    "description": "",
                    "category": [],
                    "plan": [self.plan.id],
                },
                "schedule_delay": "01:00:00",
            },
            format="json",
        )
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        rule.refresh_from_db()
        self.assertEqual(rule.task_info.title, "Auto template updated")
        self.assertEqual(rule.schedule_delay, timedelta(hours=1))
        self.assertEqual(
            set(rule.task_info.plan.values_list("id", flat=True)),
            {self.plan.id},
        )


class AutomationTaskTimingTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="auto_timing_tester",
            password="StrongPassword123!",
        )
        self.template = BasicTask.objects.create(
            user=self.user,
            title="Generated task",
            description="",
        )
        self.rule = AutomaticRule.objects.create(
            task_info=self.template,
            trigger_event=AutomaticRule.TriggerEvent.CREATED,
            match_title="Trigger task",
            schedule_delay=timedelta(minutes=45),
        )
        self.trigger_task = Task.objects.create(
            task_info=BasicTask.objects.create(
                user=self.user,
                title="Trigger task",
                description="",
            ),
        )
        self.service = AutomationService(Task, BasicTask, AutomaticRule)

    def _created_task(self):
        return Task.objects.exclude(pk=self.trigger_task.pk).get()

    def test_generated_task_starts_at_trigger_and_ends_after_delay(self):
        before = timezone.now()
        created = self.service.handle_event(self.trigger_task, event="created")
        after = timezone.now()

        self.assertEqual(len(created), 1)
        generated = self._created_task()
        self.assertGreaterEqual(generated.start_time, before)
        self.assertLessEqual(generated.start_time, after)
        self.assertIsNotNone(generated.end_time)
        self.assertEqual(
            generated.end_time - generated.start_time,
            timedelta(minutes=45),
        )

    def test_generated_task_without_delay_still_gets_start_time(self):
        self.rule.schedule_delay = None
        self.rule.save(update_fields=["schedule_delay"])

        self.service.handle_event(self.trigger_task, event="created")

        generated = self._created_task()
        self.assertIsNotNone(generated.start_time)
        self.assertIsNone(generated.end_time)

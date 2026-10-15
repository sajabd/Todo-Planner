import tempfile
from datetime import date
from pathlib import Path


from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError
from django.test import TestCase, override_settings
from django.utils import timezone

from .models import Plan, Attachment


User = get_user_model()


class PlanModelTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            password="121212",
        )

    def create_plan(self, **kwargs):
        defaults = {
            "user": self.user,
            "title": "Test plan",
            "plan_type": Plan.PlanType.YEARLY,
        }
        defaults.update(kwargs)
        return Plan.objects.create(**defaults)

    def test_create_plan(self):
        plan = self.create_plan(title="Learn Django")

        self.assertIsNotNone(plan.pk)
        self.assertEqual(plan.title, "Learn Django")
        self.assertEqual(plan.user, self.user)
        self.assertEqual(plan.plan_type, Plan.PlanType.YEARLY)

    def test_string_representation(self):
        plan = self.create_plan(title="My yearly plan")

        self.assertEqual(str(plan), "My yearly plan")

    def test_default_status_and_priority(self):
        plan = self.create_plan()

        self.assertEqual(plan.status, Plan.Status.PLANNED)
        self.assertEqual(plan.priority, Plan.Priority.LOW)

    def test_optional_fields_can_be_empty(self):
        plan = self.create_plan()

        self.assertEqual(plan.description, "")
        self.assertIsNone(plan.start_date)
        self.assertIsNone(plan.end_date)

    def test_all_plan_types(self):
        for plan_type in Plan.PlanType.values:
            with self.subTest(plan_type=plan_type):
                plan = self.create_plan(
                    title=f"Plan {plan_type}",
                    plan_type=plan_type,
                )
                self.assertEqual(plan.plan_type, plan_type)

    def test_all_statuses(self):
        for status in Plan.Status.values:
            with self.subTest(status=status):
                plan = self.create_plan(
                    title=f"Plan {status}",
                    status=status,
                )
                self.assertEqual(plan.status, status)

    def test_all_priorities(self):
        for priority in Plan.Priority.values:
            with self.subTest(priority=priority):
                plan = self.create_plan(
                    title=f"Plan {priority}",
                    priority=priority,
                )
                self.assertEqual(plan.priority, priority)

    def test_invalid_plan_type_fails_model_validation(self):
        plan = self.create_plan()
        plan.plan_type = "invalid"

        with self.assertRaises(ValidationError):
            plan.full_clean()

    def test_invalid_status_fails_model_validation(self):
        plan = self.create_plan()
        plan.status = "invalid"

        with self.assertRaises(ValidationError):
            plan.full_clean()

    def test_invalid_priority_fails_model_validation(self):
        plan = self.create_plan()
        plan.priority = "invalid"

        with self.assertRaises(ValidationError):
            plan.full_clean()

    def test_dates_are_saved(self):
        plan = self.create_plan(
            start_date=date(2026, 1, 1),
            end_date=date(2026, 12, 31),
        )

        self.assertEqual(plan.start_date, date(2026, 1, 1))
        self.assertEqual(plan.end_date, date(2026, 12, 31))

    def test_timestamps_are_created(self):
        plan = self.create_plan()

        self.assertIsNotNone(plan.created_at)
        self.assertIsNotNone(plan.updated_at)

    def test_updated_at_changes_after_save(self):
        plan = self.create_plan()
        original_updated_at = plan.updated_at

        Plan.objects.filter(pk=plan.pk).update(
            title="Changed title"
        )
        plan.refresh_from_db()

        # QuerySet.update() bypasses auto_now, so save the instance instead.
        plan.title = "Changed again"
        plan.save()
        plan.refresh_from_db()

        self.assertGreaterEqual(
            plan.updated_at,
            original_updated_at,
        )

    def test_plans_are_ordered_by_start_date(self):
        later = self.create_plan(
            title="Later",
            start_date=date(2026, 6, 1),
        )
        earlier = self.create_plan(
            title="Earlier",
            start_date=date(2026, 1, 1),
        )

        plans = list(
            Plan.objects.filter(pk__in=[later.pk, earlier.pk])
        )

        self.assertEqual(
            [plan.pk for plan in plans],
            [earlier.pk, later.pk],
        )

    def test_user_can_have_multiple_plans(self):
        self.create_plan(title="Plan 1")
        self.create_plan(title="Plan 2")

        self.assertEqual(self.user.plans.count(), 2)

    def test_deleting_user_deletes_plans(self):
        plan = self.create_plan()
        plan_pk = plan.pk

        self.user.delete()

        self.assertFalse(Plan.objects.filter(pk=plan_pk).exists())


class AttachmentModelTests(TestCase):
    def setUp(self):
        self.temp_media = tempfile.TemporaryDirectory()
        self.media_override = override_settings(
            MEDIA_ROOT=self.temp_media.name
        )
        self.media_override.enable()

        self.addCleanup(self.media_override.disable)
        self.addCleanup(self.temp_media.cleanup)

        self.user = User.objects.create_user(
            username="attachmentuser",
            password="121212",
        )

        self.plan = Plan.objects.create(
            user=self.user,
            title="Plan with attachments",
            plan_type=Plan.PlanType.WEEKLY,
        )

    def upload_file(self, name="notes.txt", content=b"Test file content"):
        return SimpleUploadedFile(
            name,
            content,
            content_type="text/plain",
        )

    def test_create_attachment(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
            original_name="my_notes.txt",
        )

        self.assertIsNotNone(attachment.pk)
        self.assertEqual(attachment.plan, self.plan)
        self.assertEqual(attachment.original_name, "my_notes.txt")
        self.assertTrue(attachment.file.name)

    def test_string_representation_uses_original_name(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
            original_name="my_notes.txt",
        )

        self.assertEqual(str(attachment), "my_notes.txt")

    def test_string_representation_falls_back_to_file_name(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file("fallback.txt"),
        )

        self.assertEqual(str(attachment), attachment.file.name)

    def test_default_media_type_is_other(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertEqual(
            attachment.media_type,
            Attachment.MediaType.OTHER,
        )

    def test_all_media_types(self):
        for media_type in Attachment.MediaType.values:
            with self.subTest(media_type=media_type):
                attachment = Attachment.objects.create(
                    plan=self.plan,
                    file=self.upload_file(
                        f"{media_type}.txt"
                    ),
                    media_type=media_type,
                )

                self.assertEqual(attachment.media_type, media_type)

    def test_invalid_media_type_fails_model_validation(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )
        attachment.media_type = "invalid"

        with self.assertRaises(ValidationError):
            attachment.full_clean()

    def test_caption_can_be_empty(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertEqual(attachment.caption, "")

    def test_original_name_can_be_empty(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertEqual(attachment.original_name, "")

    def test_uploaded_at_is_created(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertIsNotNone(attachment.uploaded_at)

    def test_file_exists_on_disk(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertTrue(Path(attachment.file.path).exists())

    def test_attachment_appears_in_plan_related_manager(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )

        self.assertIn(attachment, self.plan.attachments.all())

    def test_plan_can_have_multiple_attachments(self):
        Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file("first.txt"),
        )
        Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file("second.txt"),
        )

        self.assertEqual(self.plan.attachments.count(), 2)

    def test_deleting_plan_deletes_attachment_records(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
        )
        attachment_pk = attachment.pk

        self.plan.delete()

        self.assertFalse(
            Attachment.objects.filter(pk=attachment_pk).exists()
        )

    def test_attachment_can_be_reloaded_from_database(self):
        attachment = Attachment.objects.create(
            plan=self.plan,
            file=self.upload_file(),
            media_type=Attachment.MediaType.DOCUMENT,
            original_name="document.txt",
            caption="My document",
        )

        saved = Attachment.objects.get(pk=attachment.pk)

        self.assertEqual(saved.media_type, Attachment.MediaType.DOCUMENT)
        self.assertEqual(saved.original_name, "document.txt")
        self.assertEqual(saved.caption, "My document")

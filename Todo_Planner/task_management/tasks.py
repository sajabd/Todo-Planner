from datetime import timedelta
from celery import shared_task
import requests
from django.conf import settings
from django.utils import timezone
from .models import Notification, Task
from django.core.mail import send_mail
from .services.periodic_service import generate_due_periodic_tasks


def _send_telegram_message(chat_id: str, text: str) -> bool:
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
    if not token or not chat_id:
        return False
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        response = requests.post(
            url,
            json={"chat_id": chat_id, "text": text},
            timeout=10,
        )
        return response.ok
    except requests.RequestException:
        return False


def _send_email(user, title: str, message: str) -> bool:
    recipient = (getattr(user, "email", "") or "").strip()
    if not recipient:
        return False

    try:
        sent_count = send_mail(
            subject=title,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER,
            recipient_list=[recipient],
            fail_silently=False,
        )
        return sent_count > 0
    except Exception as exc:
        return False


@shared_task(name="task_management.tasks.send_task_reminders")
def send_task_reminders():
    now = timezone.now()
    window_end = now + timedelta(minutes=5)

    active_tasks = (
        Task.objects.exclude(status=Task.Status.COMPLETED)
        .select_related("task_info__user")
    )

    for task in active_tasks:
        user = task.task_info.user
        title = task.task_info.title or f"Task #{task.id}"
        chat_id = getattr(user, "telegram_chat_id", None)

        # ۵ دقیقه قبل از شروع تسک
        if task.start_time and now <= task.start_time <= window_end:
            already_sent = Notification.objects.filter(
                task=task, event_type=Notification.EVENT_START
            ).exists()
            if not already_sent:
                message = f"تسک «{title}» تا ۵ دقیقه دیگر شروع می‌شود."
                sent = _send_telegram_message(chat_id, message)
                notif = Notification.objects.create(
                    user=user,
                    task=task,
                    event_type=Notification.EVENT_START,
                    title="شروع نزدیک تسک",
                    message=message,
                    sent_telegram=sent,
                )
                email_sent = _send_email(notif.user, notif.title, notif.message)

        # ۵ دقیقه قبل از پایان تسک
        if task.end_time and now <= task.end_time <= window_end:
            already_sent = Notification.objects.filter(
                task=task, event_type=Notification.EVENT_END
            ).exists()
            if not already_sent:
                message = f"مهلت تسک «{title}» تا ۵ دقیقه دیگر به پایان می‌رسد."
                sent = _send_telegram_message(chat_id, message)
                notif = Notification.objects.create(
                    user=user,
                    task=task,
                    event_type=Notification.EVENT_END,
                    title="پایان نزدیک تسک",
                    message=message,
                    sent_telegram=sent,
                )
                email_sent = _send_email(notif.user, notif.title, notif.message)


@shared_task(name="task_management.tasks.generate_periodic_tasks_job")
def generate_periodic_tasks_job():
    created_count = generate_due_periodic_tasks()
    return {"created_tasks": created_count}

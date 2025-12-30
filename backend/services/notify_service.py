from ..extensions import db
from ..models.notification import Notification
from ..models.email_log import EmailLog


def create_notification(
    user_id: int,
    event_type: str,
    title: str,
    message: str,
    related_type=None,
    related_id=None
) -> Notification:
    """
    Tworzy rekord powiadomienia (symulacja notification center).
    Uwaga: commit wykonuje kod wywołujący (routes), a nie ta funkcja.
    """
    notif = Notification(
        user_id=user_id,
        event_type=event_type,
        title=title,
        message=message,
        related_type=related_type,
        related_id=related_id
    )
    db.session.add(notif)
    return notif


def log_email(to_email: str, subject: str, body: str, event_type: str) -> EmailLog:
    """
    Symulacja e-maila: zapis do tabeli email_logs.
    Commit wykonuje kod wywołujący (routes).
    """
    email = EmailLog(
        to_email=to_email,
        subject=subject,
        body=body,
        event_type=event_type
    )
    db.session.add(email)
    return email

from datetime import datetime
from ..extensions import db


class EmailLog(db.Model):
    __tablename__ = "email_logs"

    id = db.Column(db.Integer, primary_key=True)

    to_email = db.Column(db.String(120), nullable=False)
    subject = db.Column(db.String(200), nullable=False)
    body = db.Column(db.Text, nullable=False)

    # typ zdarzenia
    event_type = db.Column(db.String(60), nullable=False)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "to_email": self.to_email,
            "subject": self.subject,
            "body": self.body,
            "event_type": self.event_type,
            "created_at": self.created_at.isoformat()
        }

from datetime import datetime
from ..extensions import db


class WorkLog(db.Model):
    __tablename__ = "worklogs"

    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    volunteer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    date = db.Column(db.String(30), nullable=False)

    hours = db.Column(db.Float, nullable=False)

    note = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "volunteer_id": self.volunteer_id,
            "date": self.date,
            "hours": self.hours,
            "note": self.note or "",
            "created_at": self.created_at.isoformat()
        }

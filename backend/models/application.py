from datetime import datetime
from ..extensions import db


class Application(db.Model):
    __tablename__ = "applications"

    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    volunteer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    motivation = db.Column(db.Text, nullable=True)

    # "oczekuje" | "zaakceptowana" | "odrzucona"
    status = db.Column(db.String(30), nullable=False, default="oczekuje")

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "volunteer_id": self.volunteer_id,
            "motivation": self.motivation or "",
            "status": self.status,
            "created_at": self.created_at.isoformat()
        }

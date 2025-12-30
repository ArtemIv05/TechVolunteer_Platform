from datetime import datetime
from ..extensions import db


class Task(db.Model):
    __tablename__ = "tasks"

    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)

    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=True)

    status = db.Column(db.String(30), nullable=False, default="nowe")

    priority = db.Column(db.Integer, nullable=False, default=3)

    due_date = db.Column(db.String(30), nullable=True) 
    assignee_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self, include_assignee=False):
        data = {
            "id": self.id,
            "project_id": self.project_id,
            "title": self.title,
            "description": self.description or "",
            "status": self.status,
            "priority": self.priority,
            "due_date": self.due_date or "",
            "assignee_id": self.assignee_id,
            "created_at": self.created_at.isoformat()
        }
        if include_assignee and self.assignee:
            data["assignee"] = self.assignee.to_dict()
        return data

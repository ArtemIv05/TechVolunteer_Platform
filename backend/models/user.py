from datetime import datetime
from ..extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    email = db.Column(db.String(120), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)

    role = db.Column(db.String(30), nullable=False, default="wolontariusz")

    skills = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # relacje
    projects = db.relationship("Project", backref="organization", lazy=True, cascade="all, delete-orphan")
    applications = db.relationship("Application", backref="volunteer", lazy=True, cascade="all, delete-orphan")
    tasks_assigned = db.relationship("Task", backref="assignee", lazy=True)

    notifications = db.relationship("Notification", backref="user", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "name": self.name,
            "role": self.role,
            "skills": self.skills or "",
            "created_at": self.created_at.isoformat()
        }

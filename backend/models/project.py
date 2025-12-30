from datetime import datetime
from ..extensions import db


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)

    org_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)

    category = db.Column(db.String(80), nullable=False, default="Inne")

    location_type = db.Column(db.String(30), nullable=False, default="zdalnie")

    status = db.Column(db.String(30), nullable=False, default="otwarty")

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    applications = db.relationship("Application", backref="project", lazy=True, cascade="all, delete-orphan")
    tasks = db.relationship("Task", backref="project", lazy=True, cascade="all, delete-orphan")

    def to_dict(self, include_org=False):
        data = {
            "id": self.id,
            "org_id": self.org_id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "location_type": self.location_type,
            "status": self.status,
            "created_at": self.created_at.isoformat()
        }
        if include_org and self.organization:
            data["organization"] = self.organization.to_dict()
        return data

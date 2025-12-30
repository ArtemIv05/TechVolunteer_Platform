from flask import Blueprint, jsonify
from ..models.user import User
from ..models.project import Project
from ..models.application import Application
from ..models.task import Task
from ..models.worklog import WorkLog

user_bp = Blueprint("user_bp", __name__)


@user_bp.route("/<int:user_id>", methods=["GET"])
def get_user(user_id):
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict()), 200


@user_bp.route("/<int:user_id>/overview", methods=["GET"])
def get_user_overview(user_id):
    """
    Zwraca dane do panelu użytkownika:
    - podstawowe info o user
    - projekty organizacji (jeśli rola=organizacja)
    - zgłoszenia wolontariusza (jeśli rola=wolontariusz)
    - zadania przypisane (assignee_id)
    - worklogi wolontariusza (volunteer_id)
    """
    user = User.query.get_or_404(user_id)

    payload = {
        "user": user.to_dict(),
        "my_projects": [],
        "my_applications": [],
        "my_tasks": [],
        "my_worklogs": [],
        "my_total_hours": 0.0
    }

    # Projekty dla organizacji
    if user.role == "organizacja":
        projects = Project.query.filter_by(org_id=user.id).order_by(Project.created_at.desc()).all()
        payload["my_projects"] = [p.to_dict(include_org=True) for p in projects]

        # Zgłoszenia do projektów organizacji (przydatne w panelu)
        proj_ids = [p.id for p in projects]
        if proj_ids:
            apps = Application.query.filter(Application.project_id.in_(proj_ids)).order_by(Application.created_at.desc()).all()
            payload["incoming_applications"] = [a.to_dict() for a in apps]
        else:
            payload["incoming_applications"] = []

    # Zgłoszenia wolontariusza
    if user.role == "wolontariusz":
        apps = Application.query.filter_by(volunteer_id=user.id).order_by(Application.created_at.desc()).all()
        payload["my_applications"] = [a.to_dict() for a in apps]

        worklogs = WorkLog.query.filter_by(volunteer_id=user.id).order_by(WorkLog.created_at.desc()).all()
        payload["my_worklogs"] = [w.to_dict() for w in worklogs]
        payload["my_total_hours"] = float(sum([w.hours for w in worklogs]) if worklogs else 0.0)

    # Zadania przypisane
    tasks = Task.query.filter_by(assignee_id=user.id).order_by(Task.created_at.desc()).all()
    payload["my_tasks"] = [t.to_dict(include_assignee=True) for t in tasks]

    return jsonify(payload), 200

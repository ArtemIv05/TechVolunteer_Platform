from flask import Blueprint, jsonify
from sqlalchemy import func
from ..extensions import db
from ..models.user import User
from ..models.project import Project
from ..models.application import Application
from ..models.task import Task
from ..models.worklog import WorkLog

analytics_bp = Blueprint("analytics_bp", __name__)


@analytics_bp.route("/summary", methods=["GET"])
def summary():
    total_users = User.query.count()
    total_projects = Project.query.count()
    total_applications = Application.query.count()
    total_tasks = Task.query.count()

    by_role = db.session.query(User.role, func.count(User.id)).group_by(User.role).all()
    users_by_role = [{"role": r, "count": c} for (r, c) in by_role]

    by_status = db.session.query(Project.status, func.count(Project.id)).group_by(Project.status).all()
    projects_by_status = [{"status": s, "count": c} for (s, c) in by_status]

    total_hours = db.session.query(func.coalesce(func.sum(WorkLog.hours), 0.0)).scalar()

    # Top projekty wg godzin
    top_projects = (
        db.session.query(WorkLog.project_id, func.coalesce(func.sum(WorkLog.hours), 0.0).label("hours"))
        .group_by(WorkLog.project_id)
        .order_by(func.sum(WorkLog.hours).desc())
        .limit(5)
        .all()
    )
    top_projects_payload = []
    for pid, hours in top_projects:
        proj = Project.query.get(pid)
        top_projects_payload.append({
            "project_id": pid,
            "project_title": proj.title if proj else f"Projekt #{pid}",
            "hours": float(hours or 0.0)
        })

    # Top wolontariusze wg godzin
    top_volunteers = (
        db.session.query(WorkLog.volunteer_id, func.coalesce(func.sum(WorkLog.hours), 0.0).label("hours"))
        .group_by(WorkLog.volunteer_id)
        .order_by(func.sum(WorkLog.hours).desc())
        .limit(5)
        .all()
    )
    top_volunteers_payload = []
    for vid, hours in top_volunteers:
        u = User.query.get(vid)
        top_volunteers_payload.append({
            "volunteer_id": vid,
            "volunteer_name": u.name if u else f"Użytkownik #{vid}",
            "hours": float(hours or 0.0)
        })

    return jsonify({
        "total_users": total_users,
        "total_projects": total_projects,
        "total_applications": total_applications,
        "total_tasks": total_tasks,
        "users_by_role": users_by_role,
        "projects_by_status": projects_by_status,
        "total_hours": float(total_hours or 0.0),
        "top_projects_by_hours": top_projects_payload,
        "top_volunteers_by_hours": top_volunteers_payload
    }), 200

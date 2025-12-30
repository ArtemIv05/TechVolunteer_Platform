from flask import Blueprint, request, jsonify
from sqlalchemy import func
from ..extensions import db
from ..models.user import User
from ..models.project import Project
from ..models.worklog import WorkLog
from ..services.notify_service import create_notification, log_email

worklog_bp = Blueprint("worklog_bp", __name__)


@worklog_bp.route("/", methods=["POST"])
def create_worklog():
    """
    Dodanie wpisu godzinowego.
    """
    data = request.get_json() or {}
    required = ["actor_id", "project_id", "volunteer_id", "date", "hours"]
    if not all(k in data and str(data[k]).strip() for k in required):
        return jsonify({"message": "Wymagane pola: actor_id, project_id, volunteer_id, date, hours."}), 400

    try:
        actor_id = int(data["actor_id"])
        project_id = int(data["project_id"])
        volunteer_id = int(data["volunteer_id"])
        hours = float(data["hours"])
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowy format danych (id/hours)."}), 400

    if hours <= 0 or hours > 24:
        return jsonify({"message": "Liczba godzin musi być w zakresie 0–24."}), 400

    actor = User.query.get(actor_id)
    project = Project.query.get(project_id)
    volunteer = User.query.get(volunteer_id)

    if not actor or not project or not volunteer:
        return jsonify({"message": "Nie znaleziono użytkownika lub projektu."}), 404

    if volunteer.role != "wolontariusz":
        return jsonify({"message": "volunteer_id musi wskazywać użytkownika z rolą 'wolontariusz'."}), 400

    is_self = actor.role == "wolontariusz" and actor.id == volunteer_id
    is_owner_org = actor.role == "organizacja" and project.org_id == actor.id
    is_coord = actor.role == "koordynator"

    if not (is_self or is_owner_org or is_coord):
        return jsonify({"message": "Brak uprawnień do dodania wpisu godzinowego."}), 403

    date_str = str(data["date"]).strip()
    note = (data.get("note") or "").strip() or None

    wl = WorkLog(
        project_id=project_id,
        volunteer_id=volunteer_id,
        date=date_str,
        hours=hours,
        note=note
    )

    db.session.add(wl)

    # Powiadomienie + email do organizacji projektu
    org = User.query.get(project.org_id)
    if org:
        create_notification(
            user_id=org.id,
            event_type="worklog_added",
            title="Dodano wpis godzinowy",
            message=f"W projekcie '{project.title}' dodano wpis: {hours}h (wolontariusz: {volunteer.name}, data: {date_str}).",
            related_type="project",
            related_id=project.id
        )
        log_email(
            to_email=org.email,
            subject="TechVolunteer: dodano godziny do projektu",
            body=f"Projekt: {project.title}\nWolontariusz: {volunteer.name}\nData: {date_str}\nGodziny: {hours}\nNotatka: {note or '-'}",
            event_type="worklog_added"
        )

    db.session.commit()

    return jsonify({
        "message": "Wpis godzinowy został dodany.",
        "worklog": wl.to_dict()
    }), 201


@worklog_bp.route("/project/<int:project_id>", methods=["GET"])
def list_worklogs_for_project(project_id):
    project = Project.query.get_or_404(project_id)

    logs = WorkLog.query.filter_by(project_id=project.id).order_by(WorkLog.created_at.desc()).all()
    total_hours = db.session.query(func.coalesce(func.sum(WorkLog.hours), 0.0)).filter(WorkLog.project_id == project.id).scalar()

    return jsonify({
        "project": project.to_dict(include_org=True),
        "total_hours": float(total_hours or 0.0),
        "worklogs": [l.to_dict() for l in logs]
    }), 200


@worklog_bp.route("/user/<int:user_id>", methods=["GET"])
def list_worklogs_for_user(user_id):
    user = User.query.get_or_404(user_id)
    if user.role != "wolontariusz":
        return jsonify({"message": "Użytkownik nie jest wolontariuszem."}), 400

    logs = WorkLog.query.filter_by(volunteer_id=user.id).order_by(WorkLog.created_at.desc()).all()
    total_hours = db.session.query(func.coalesce(func.sum(WorkLog.hours), 0.0)).filter(WorkLog.volunteer_id == user.id).scalar()

    return jsonify({
        "user": user.to_dict(),
        "total_hours": float(total_hours or 0.0),
        "worklogs": [l.to_dict() for l in logs]
    }), 200

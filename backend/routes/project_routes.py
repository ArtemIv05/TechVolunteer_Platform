from flask import Blueprint, request, jsonify
from ..extensions import db
from ..models.user import User
from ..models.project import Project
from ..models.application import Application
from ..services.notify_service import create_notification, log_email

project_bp = Blueprint("project_bp", __name__)


@project_bp.route("/", methods=["GET"])
def list_projects():
    """
    Filtry (opcjonalne):
    - q: szukaj w title/description
    - category
    - location_type
    - status
    """
    q = (request.args.get("q") or "").strip().lower()
    category = (request.args.get("category") or "").strip()
    location_type = (request.args.get("location_type") or "").strip()
    status = (request.args.get("status") or "").strip()

    query = Project.query

    if q:
        query = query.filter(
            (Project.title.ilike(f"%{q}%")) | (Project.description.ilike(f"%{q}%"))
        )
    if category:
        query = query.filter(Project.category == category)
    if location_type:
        query = query.filter(Project.location_type == location_type)
    if status:
        query = query.filter(Project.status == status)

    projects = query.order_by(Project.created_at.desc()).all()
    return jsonify([p.to_dict(include_org=True) for p in projects]), 200


@project_bp.route("/", methods=["POST"])
def create_project():
    """
    Tworzenie projektu przez organizację.
    JSON:
    {
      "org_id": 2,
      "title": "...",
      "description": "...",
      "category": "Web",
      "location_type": "zdalnie"
    }
    """
    data = request.get_json() or {}
    required = ["org_id", "title", "description"]
    if not all(k in data and str(data[k]).strip() for k in required):
        return jsonify({"message": "Wymagane pola: org_id, title, description."}), 400

    try:
        org_id = int(data["org_id"])
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowy org_id."}), 400

    org = User.query.get(org_id)
    if not org or org.role != "organizacja":
        return jsonify({"message": "Tylko użytkownik z rolą 'organizacja' może tworzyć projekty."}), 403

    project = Project(
        org_id=org_id,
        title=data["title"].strip(),
        description=data["description"].strip(),
        category=(data.get("category") or "Inne").strip(),
        location_type=(data.get("location_type") or "zdalnie").strip(),
        status="otwarty"
    )
    db.session.add(project)
    db.session.commit()

    return jsonify(project.to_dict(include_org=True)), 201


@project_bp.route("/<int:project_id>", methods=["GET"])
def get_project(project_id):
    project = Project.query.get_or_404(project_id)
    payload = project.to_dict(include_org=True)

    apps = Application.query.filter_by(project_id=project.id).order_by(Application.created_at.desc()).all()
    payload["applications"] = [a.to_dict() for a in apps]

    payload["tasks"] = [t.to_dict(include_assignee=True) for t in project.tasks]

    return jsonify(payload), 200


@project_bp.route("/<int:project_id>/apply", methods=["POST"])
def apply_to_project(project_id):
    """
    Wolontariusz zgłasza się do projektu.
    JSON:
    {
      "volunteer_id": 1,
      "motivation": "..."
    }
    """
    project = Project.query.get_or_404(project_id)
    data = request.get_json() or {}

    try:
        volunteer_id = int(data.get("volunteer_id", 0))
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowy volunteer_id."}), 400

    volunteer = User.query.get(volunteer_id)
    if not volunteer or volunteer.role != "wolontariusz":
        return jsonify({"message": "Tylko użytkownik z rolą 'wolontariusz' może wysłać zgłoszenie."}), 403

    existing = Application.query.filter_by(project_id=project.id, volunteer_id=volunteer_id).first()
    if existing:
        return jsonify({"message": "Zgłoszenie do tego projektu już istnieje."}), 409

    app_obj = Application(
        project_id=project.id,
        volunteer_id=volunteer_id,
        motivation=(data.get("motivation") or "").strip() or None,
        status="oczekuje"
    )
    db.session.add(app_obj)

    # Powiadomienie + email do organizacji
    org = User.query.get(project.org_id)
    if org:
        create_notification(
            user_id=org.id,
            event_type="application_created",
            title="Nowe zgłoszenie do projektu",
            message=f"Wolontariusz '{volunteer.name}' wysłał zgłoszenie do projektu: '{project.title}'.",
            related_type="application",
            related_id=None
        )
        log_email(
            to_email=org.email,
            subject="TechVolunteer: nowe zgłoszenie do projektu",
            body=f"Nowe zgłoszenie do projektu '{project.title}'. Wolontariusz: {volunteer.name} ({volunteer.email}).",
            event_type="application_created"
        )

    db.session.commit()

    return jsonify({
        "message": "Zgłoszenie zostało wysłane.",
        "application": app_obj.to_dict()
    }), 201


@project_bp.route("/applications/<int:application_id>/status", methods=["PATCH"])
def update_application_status(application_id):
    """
    Organizacja lub koordynator zmienia status zgłoszenia.
    JSON:
    {
      "actor_id": 2,
      "status": "zaakceptowana" | "odrzucona" | "oczekuje"
    }
    """
    app_obj = Application.query.get_or_404(application_id)
    data = request.get_json() or {}

    try:
        actor_id = int(data.get("actor_id", 0))
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowy actor_id."}), 400

    actor = User.query.get(actor_id)
    if not actor:
        return jsonify({"message": "Nie znaleziono użytkownika wykonującego akcję."}), 404

    new_status = (data.get("status") or "").strip().lower()
    if new_status not in ["zaakceptowana", "odrzucona", "oczekuje"]:
        return jsonify({"message": "Nieprawidłowy status."}), 400

    project = Project.query.get(app_obj.project_id)
    is_owner_org = actor.role == "organizacja" and project and project.org_id == actor.id
    is_coord = actor.role == "koordynator"
    if not (is_owner_org or is_coord):
        return jsonify({"message": "Brak uprawnień do zmiany statusu zgłoszenia."}), 403

    app_obj.status = new_status

    # Powiadomienie + email do wolontariusza
    volunteer = User.query.get(app_obj.volunteer_id)
    if volunteer and project:
        create_notification(
            user_id=volunteer.id,
            event_type="application_status_changed",
            title="Zmieniono status zgłoszenia",
            message=f"Twoje zgłoszenie do projektu '{project.title}' ma teraz status: {new_status}.",
            related_type="project",
            related_id=project.id
        )
        log_email(
            to_email=volunteer.email,
            subject="TechVolunteer: status Twojego zgłoszenia",
            body=f"Status zgłoszenia do projektu '{project.title}' został zmieniony na: {new_status}.",
            event_type="application_status_changed"
        )

    db.session.commit()

    return jsonify(app_obj.to_dict()), 200

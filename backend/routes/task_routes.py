from flask import Blueprint, request, jsonify
from ..extensions import db
from ..models.user import User
from ..models.project import Project
from ..models.task import Task
from ..services.notify_service import create_notification, log_email

task_bp = Blueprint("task_bp", __name__)


@task_bp.route("/", methods=["POST"])
def create_task():
    """
    Tworzenie zadania w projekcie (organizacja-właściciel lub koordynator).
    """
    data = request.get_json() or {}
    required = ["actor_id", "project_id", "title"]
    if not all(k in data and str(data[k]).strip() for k in required):
        return jsonify({"message": "Wymagane pola: actor_id, project_id, title."}), 400

    try:
        actor_id = int(data["actor_id"])
        project_id = int(data["project_id"])
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowe identyfikatory."}), 400

    actor = User.query.get(actor_id)
    project = Project.query.get(project_id)
    if not actor or not project:
        return jsonify({"message": "Nie znaleziono aktora lub projektu."}), 404

    is_owner_org = actor.role == "organizacja" and project.org_id == actor.id
    is_coord = actor.role == "koordynator"
    if not (is_owner_org or is_coord):
        return jsonify({"message": "Brak uprawnień do tworzenia zadań w tym projekcie."}), 403

    assignee_id = data.get("assignee_id")
    if assignee_id is not None and assignee_id != "":
        try:
            assignee_id = int(assignee_id)
        except (TypeError, ValueError):
            return jsonify({"message": "Nieprawidłowy assignee_id."}), 400
    else:
        assignee_id = None

    task = Task(
        project_id=project.id,
        title=data["title"].strip(),
        description=(data.get("description") or "").strip() or None,
        status=(data.get("status") or "nowe").strip().lower(),
        priority=int(data.get("priority", 3)),
        due_date=(data.get("due_date") or "").strip() or None,
        assignee_id=assignee_id
    )
    db.session.add(task)

    # Powiadomienie + email do przypisanego wolontariusza (jeśli jest)
    if assignee_id:
        assignee = User.query.get(assignee_id)
        if assignee:
            create_notification(
                user_id=assignee.id,
                event_type="task_assigned",
                title="Przypisano Ci nowe zadanie",
                message=f"Zadanie '{task.title}' zostało przypisane w projekcie '{project.title}'.",
                related_type="task",
                related_id=None
            )
            log_email(
                to_email=assignee.email,
                subject="TechVolunteer: nowe zadanie",
                body=f"Przypisano Ci zadanie '{task.title}' w projekcie '{project.title}'.",
                event_type="task_assigned"
            )

    db.session.commit()

    return jsonify(task.to_dict(include_assignee=True)), 201


@task_bp.route("/<int:task_id>", methods=["PATCH"])
def update_task(task_id):
    """
    Aktualizacja zadania (organizacja-właściciel lub koordynator).
    """
    task = Task.query.get_or_404(task_id)
    data = request.get_json() or {}

    try:
        actor_id = int(data.get("actor_id", 0))
    except (TypeError, ValueError):
        return jsonify({"message": "Nieprawidłowy actor_id."}), 400

    actor = User.query.get(actor_id)
    project = Project.query.get(task.project_id)
    if not actor or not project:
        return jsonify({"message": "Nie znaleziono użytkownika lub projektu."}), 404

    is_owner_org = actor.role == "organizacja" and project.org_id == actor.id
    is_coord = actor.role == "koordynator"
    if not (is_owner_org or is_coord):
        return jsonify({"message": "Brak uprawnień do edycji zadań w tym projekcie."}), 403

    if "status" in data:
        new_status = (data.get("status") or "").strip().lower()
        if new_status not in ["nowe", "w toku", "zrobione", "zablokowane"]:
            return jsonify({"message": "Nieprawidłowy status zadania."}), 400
        task.status = new_status

    if "priority" in data:
        try:
            task.priority = int(data.get("priority"))
        except (TypeError, ValueError):
            return jsonify({"message": "Nieprawidłowy priorytet."}), 400

    if "assignee_id" in data:
        assignee_id = data.get("assignee_id")
        if assignee_id is None or assignee_id == "":
            task.assignee_id = None
        else:
            try:
                task.assignee_id = int(assignee_id)
            except (TypeError, ValueError):
                return jsonify({"message": "Nieprawidłowy assignee_id."}), 400

    if "title" in data:
        task.title = (data.get("title") or "").strip() or task.title
    if "description" in data:
        task.description = (data.get("description") or "").strip() or None
    if "due_date" in data:
        task.due_date = (data.get("due_date") or "").strip() or None

    db.session.commit()
    return jsonify(task.to_dict(include_assignee=True)), 200

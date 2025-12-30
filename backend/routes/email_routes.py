from flask import Blueprint, jsonify, request
from ..models.email_log import EmailLog

email_bp = Blueprint("email_bp", __name__)


@email_bp.route("/", methods=["GET"])
def list_emails():
    """
    Symulacja e-maili: lista ostatnich wiadomości.
    Parametry:
      - limit (domyślnie 50, max 200)
      - to_email (opcjonalnie filtr)
    """
    try:
        limit = int(request.args.get("limit", 50))
    except (TypeError, ValueError):
        limit = 50
    limit = max(1, min(limit, 200))

    to_email = (request.args.get("to_email") or "").strip().lower()

    query = EmailLog.query
    if to_email:
        query = query.filter(EmailLog.to_email.ilike(to_email))

    emails = query.order_by(EmailLog.created_at.desc()).limit(limit).all()
    return jsonify([e.to_dict() for e in emails]), 200

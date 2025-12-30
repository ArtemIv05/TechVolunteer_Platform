from flask import Blueprint, request, jsonify
from ..extensions import db
from ..models.user import User
from ..models.notification import Notification

notification_bp = Blueprint("notification_bp", __name__)


@notification_bp.route("/user/<int:user_id>", methods=["GET"])
def list_notifications(user_id):
    user = User.query.get_or_404(user_id)

    only_unread = (request.args.get("only_unread") or "").strip().lower() == "true"
    query = Notification.query.filter_by(user_id=user.id)
    if only_unread:
        query = query.filter_by(is_read=False)

    notifs = query.order_by(Notification.created_at.desc()).limit(100).all()
    return jsonify([n.to_dict() for n in notifs]), 200


@notification_bp.route("/<int:notification_id>/read", methods=["PATCH"])
def mark_as_read(notification_id):
    notif = Notification.query.get_or_404(notification_id)
    notif.is_read = True
    db.session.commit()
    return jsonify(notif.to_dict()), 200


@notification_bp.route("/user/<int:user_id>/read_all", methods=["PATCH"])
def mark_all_as_read(user_id):
    user = User.query.get_or_404(user_id)
    Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "Wszystkie powiadomienia zostały oznaczone jako przeczytane."}), 200

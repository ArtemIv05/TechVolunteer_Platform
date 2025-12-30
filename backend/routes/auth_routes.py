from flask import Blueprint, request, jsonify
from ..extensions import db
from ..models.user import User

auth_bp = Blueprint("auth_bp", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    required = ["email", "name", "role"]
    if not all(k in data and str(data[k]).strip() for k in required):
        return jsonify({"message": "Wymagane pola: email, name, role."}), 400

    email = data["email"].strip().lower()
    name = data["name"].strip()
    role = data["role"].strip().lower()

    if role not in ["wolontariusz", "organizacja", "koordynator"]:
        return jsonify({"message": "Nieprawidłowa rola. Dozwolone: wolontariusz, organizacja, koordynator."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"message": "Użytkownik z takim adresem e-mail już istnieje."}), 409

    user = User(email=email, name=name, role=role, skills=(data.get("skills") or "").strip() or None)
    db.session.add(user)
    db.session.commit()

    return jsonify(user.to_dict()), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Prosty login prototypowy: podajesz tylko email, backend zwraca user_id i rolę.
    (Bez haseł / JWT — można rozbudować później.)
    """
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    if not email:
        return jsonify({"message": "Podaj e-mail."}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "Nie znaleziono użytkownika."}), 404

    return jsonify({
        "message": "Zalogowano pomyślnie.",
        "user": user.to_dict()
    }), 200

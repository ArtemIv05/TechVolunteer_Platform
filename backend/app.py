import os
from flask import Flask, jsonify
from flask_cors import CORS

from .extensions import db
from .models import User
from .routes import (
    auth_bp,
    user_bp,
    project_bp,
    task_bp,
    analytics_bp,
    worklog_bp,
    notification_bp,
    email_bp
)


def create_app():
    app = Flask(__name__)
    CORS(app)

    base_dir = os.path.abspath(os.path.dirname(__file__))
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + os.path.join(base_dir, "database.db")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    # blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(user_bp, url_prefix="/api/users")
    app.register_blueprint(project_bp, url_prefix="/api/projects")
    app.register_blueprint(task_bp, url_prefix="/api/tasks")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
    app.register_blueprint(worklog_bp, url_prefix="/api/worklogs")
    app.register_blueprint(notification_bp, url_prefix="/api/notifications")
    app.register_blueprint(email_bp, url_prefix="/api/emails")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"}), 200

    return app


def seed_demo_users():
    """
    Tworzy 3 przykładowych użytkowników, jeśli nie istnieją.
    """
    demo = [
        {"email": "adam.vol@demo.pl", "name": "Adam Wolontariusz", "role": "wolontariusz", "skills": "Python, Flask, HTML"},
        {"email": "fundacja@demo.pl", "name": "Fundacja Dobry Kod", "role": "organizacja", "skills": "Projekty społeczne"},
        {"email": "koord@demo.pl", "name": "Kasia Koordynator", "role": "koordynator", "skills": "Zarządzanie projektami"},
    ]

    for u in demo:
        exists = User.query.filter_by(email=u["email"]).first()
        if not exists:
            db.session.add(User(
                email=u["email"],
                name=u["name"],
                role=u["role"],
                skills=u["skills"]
            ))
    db.session.commit()


app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        seed_demo_users()
        print("Baza danych (SQLite) jest gotowa. Demo użytkownicy są dostępni.")
        print("API: http://127.0.0.1:3000/api/health")

    app.run(debug=True, port=3000)

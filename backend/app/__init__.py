"""
RailGuard Backend - Application Factory
Creates and configures the Flask application instance.
"""

import os
from flask import Flask
from .config import config_map
from .extensions import db, jwt, cors


def create_app(env: str = None) -> Flask:
    """
    Flask application factory.
    :param env: 'development' or 'production'. Defaults to FLASK_ENV env var.
    """
    app = Flask(__name__)

    # Load configuration
    env = env or os.getenv("FLASK_ENV", "development")
    app.config.from_object(config_map.get(env, config_map["development"]))

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)

    @jwt.user_lookup_loader
    def user_lookup_callback(_jwt_header, jwt_data):
        from .models.user import User
        try:
            return User.query.get(int(jwt_data["sub"]))
        except (ValueError, TypeError, KeyError):
            return None

    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["FRONTEND_URL"]}},
        supports_credentials=True,
    )

    # Register blueprints
    from .routes.auth import auth_bp
    from .routes.geo import geo_bp
    from .routes.qr import qr_bp
    from .routes.bookings import bookings_bp
    from .routes.tracks import tracks_bp
    from .routes.admin import admin_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(geo_bp, url_prefix="/api/geo")
    app.register_blueprint(qr_bp, url_prefix="/api/qr")
    app.register_blueprint(bookings_bp, url_prefix="/api/bookings")
    app.register_blueprint(tracks_bp, url_prefix="/api/tracks")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    # Create all tables on startup (dev only; use migrations in prod)
    with app.app_context():
        db.create_all()

    return app

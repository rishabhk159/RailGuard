"""
RailGuard - Admin Routes
Admin-only endpoints for managing users, bookings, logs, and analytics.

Endpoints:
  GET  /api/admin/users            - List all users
  GET  /api/admin/bookings         - List all bookings
  GET  /api/admin/logs             - List all verification logs
  GET  /api/admin/analytics        - Dashboard analytics summary
  PUT  /api/admin/users/<id>/role  - Change user role
"""

from flask import Blueprint, request, jsonify
from sqlalchemy import func

from ..extensions import db
from ..models.user import User
from ..models.booking import Booking
from ..models.verification_log import VerificationLog
from ..models.qr_token import QRToken
from ..models.railway_track import RailwayTrack
from ..utils.decorators import admin_required

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/users", methods=["GET"])
@admin_required
def list_users():
    """Return all registered users."""
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]}), 200


@admin_bp.route("/users/<int:user_id>/role", methods=["PUT"])
@admin_required
def update_role(user_id):
    """Update a user's role (user/admin)."""
    data = request.get_json(silent=True) or {}
    new_role = data.get("role", "user")
    if new_role not in ("user", "admin"):
        return jsonify({"error": "Role must be 'user' or 'admin'"}), 422

    user = User.query.get_or_404(user_id)
    user.role = new_role
    db.session.commit()
    return jsonify({"message": "Role updated", "user": user.to_dict()}), 200


@admin_bp.route("/bookings", methods=["GET"])
@admin_required
def list_all_bookings():
    """Return all bookings with user details."""
    bookings = Booking.query.order_by(Booking.created_at.desc()).all()
    result = []
    for b in bookings:
        d = b.to_dict()
        d["user_name"] = b.user.full_name if b.user else "Unknown"
        d["user_email"] = b.user.email if b.user else "Unknown"
        result.append(d)
    return jsonify({"bookings": result}), 200


@admin_bp.route("/logs", methods=["GET"])
@admin_required
def list_logs():
    """Return all verification logs with user details."""
    logs = VerificationLog.query.order_by(VerificationLog.timestamp.desc()).limit(200).all()
    result = []
    for log in logs:
        d = log.to_dict()
        d["user_name"] = log.user.full_name if log.user else "Unknown"
        result.append(d)
    return jsonify({"logs": result}), 200


@admin_bp.route("/analytics", methods=["GET"])
@admin_required
def analytics():
    """Return dashboard analytics summary."""
    total_users = User.query.filter_by(role="user").count()
    total_bookings = Booking.query.count()
    total_restricted = VerificationLog.query.filter_by(user_status="restricted").count()
    total_qr_verified = VerificationLog.query.filter_by(qr_verified=True).count()
    total_tracks = RailwayTrack.query.count()
    total_qr_tokens = QRToken.query.count()
    active_tokens = QRToken.query.filter_by(used=False).count()

    # Bookings by status
    confirmed = Booking.query.filter_by(booking_status="confirmed").count()
    denied = Booking.query.filter_by(booking_status="denied").count()

    return jsonify({
        "total_users": total_users,
        "total_bookings": total_bookings,
        "confirmed_bookings": confirmed,
        "denied_bookings": denied,
        "total_restricted_checks": total_restricted,
        "total_qr_verified": total_qr_verified,
        "total_track_points": total_tracks,
        "total_qr_tokens": total_qr_tokens,
        "active_qr_tokens": active_tokens,
    }), 200

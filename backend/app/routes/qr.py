"""
RailGuard - QR Routes
Handles QR code generation (admin) and validation (user).

Endpoints:
  POST /api/qr/generate   (admin only)
  POST /api/qr/validate   (authenticated user)
  GET  /api/qr/list       (admin only)
"""

from datetime import datetime, timezone, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..extensions import db
from ..models.qr_token import QRToken
from ..models.verification_log import VerificationLog
from ..utils.qr_generator import generate_qr_token, build_qr_image_base64
from ..utils.decorators import admin_required

qr_bp = Blueprint("qr", __name__)


@qr_bp.route("/generate", methods=["POST"])
@admin_required
def generate_qr():
    """
    Admin generates a dynamic QR code for a specific station.
    Returns base64 PNG image and token data.
    """
    data = request.get_json(silent=True) or {}
    station_id = data.get("station_id", "STATION_001")

    payload = generate_qr_token(station_id)

    # Parse expiry from ISO string
    expiry_dt = datetime.fromisoformat(payload["expiry_time"])

    # Store token in DB
    admin_id = int(get_jwt_identity())
    qr_record = QRToken(
        token=payload["token"],
        station_id=station_id,
        expiry_time=expiry_dt,
        used=False,
        created_by=admin_id,
    )
    db.session.add(qr_record)
    db.session.commit()

    # Generate QR image
    qr_image = build_qr_image_base64(payload)

    return jsonify({
        "token": payload["token"],
        "station_id": station_id,
        "expiry_time": payload["expiry_time"],
        "qr_image": qr_image,
    }), 201


@qr_bp.route("/generate-demo", methods=["POST"])
@jwt_required()
def generate_demo_qr():
    """
    User: generate a dynamic QR code for a specific station (demo purpose).
    Returns base64 PNG image and token data.
    """
    data = request.get_json(silent=True) or {}
    station_id = data.get("station_id", "NARKATIAGANJ")

    payload = generate_qr_token(station_id)

    # Parse expiry from ISO string
    expiry_dt = datetime.fromisoformat(payload["expiry_time"])

    # Store token in DB
    user_id = int(get_jwt_identity())
    qr_record = QRToken(
        token=payload["token"],
        station_id=station_id,
        expiry_time=expiry_dt,
        used=False,
        created_by=user_id,
    )
    db.session.add(qr_record)
    db.session.commit()

    # Generate QR image
    qr_image = build_qr_image_base64(payload)

    return jsonify({
        "token": payload["token"],
        "station_id": station_id,
        "expiry_time": payload["expiry_time"],
        "qr_image": qr_image,
    }), 201


@qr_bp.route("/validate", methods=["POST"])
@jwt_required()
def validate_qr():
    """
    User submits a scanned QR token for validation.
    If valid (not expired, not used), marks it as used and logs QR verified.
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid JSON"}), 400

    token_str = data.get("token", "").strip()
    log_id = data.get("log_id")  # optional: link to a verification log

    if not token_str:
        return jsonify({"error": "Token is required"}), 422

    qr_record = QRToken.query.filter_by(token=token_str).first()
    if not qr_record:
        return jsonify({"error": "Invalid QR token"}), 404

    if not qr_record.is_valid():
        return jsonify({"error": "QR token is expired or already used"}), 410

    # Mark token as used
    qr_record.used = True

    # Update verification log if log_id provided
    if log_id:
        log = VerificationLog.query.get(log_id)
        if log:
            log.qr_verified = True

    db.session.commit()

    return jsonify({
        "message": "QR verification successful",
        "station_id": qr_record.station_id,
        "booking_unlocked": True,
    }), 200


@qr_bp.route("/list", methods=["GET"])
@admin_required
def list_qr():
    """Admin: list all QR tokens with status."""
    tokens = QRToken.query.order_by(QRToken.created_at.desc()).limit(100).all()
    return jsonify({"tokens": [t.to_dict() for t in tokens]}), 200

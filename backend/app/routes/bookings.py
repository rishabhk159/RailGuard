"""
RailGuard - Bookings Routes
Handles creating and listing ticket bookings.

Endpoints:
  POST /api/bookings/       - Create a new booking
  GET  /api/bookings/       - List current user's bookings
  GET  /api/bookings/<id>   - Get single booking detail
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date

from ..extensions import db
from ..models.booking import Booking
from ..models.qr_token import QRToken

bookings_bp = Blueprint("bookings", __name__)


@bookings_bp.route("/", methods=["POST"])
@jwt_required()
def create_booking():
    """
    Create a ticket booking.
    If the user was near a track, a valid qr_token must be supplied.
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid JSON"}), 400

    required = ["source_station", "destination_station", "journey_date", "passenger_name"]
    for field in required:
        if not data.get(field, ""):
            return jsonify({"error": f"'{field}' is required"}), 422

    user_id = int(get_jwt_identity())
    near_track = data.get("near_track", False)
    qr_token_str = data.get("qr_token", "")
    qr_verified = False

    # If user is near a track, validate the QR token
    if near_track:
        if not qr_token_str:
            return jsonify({
                "error": "QR verification required. You are near a railway track.",
                "qr_required": True,
            }), 403

        qr_record = QRToken.query.filter_by(token=qr_token_str).first()
        if not qr_record or not qr_record.is_valid():
            return jsonify({
                "error": "Invalid or expired QR token",
                "qr_required": True,
            }), 403

        # Consume the token
        qr_record.used = True
        qr_verified = True

    # Parse journey date
    try:
        journey_date = date.fromisoformat(data["journey_date"])
    except ValueError:
        return jsonify({"error": "Invalid journey_date format. Use YYYY-MM-DD"}), 422

    booking = Booking(
        user_id=user_id,
        source_station=data["source_station"].strip(),
        destination_station=data["destination_station"].strip(),
        journey_date=journey_date,
        passenger_name=data["passenger_name"].strip(),
        booking_status="confirmed",
        qr_verified=qr_verified,
    )
    db.session.add(booking)
    db.session.commit()

    return jsonify({
        "message": "Booking confirmed!",
        "booking": booking.to_dict(),
    }), 201


@bookings_bp.route("/", methods=["GET"])
@jwt_required()
def list_bookings():
    """List all bookings for the authenticated user."""
    user_id = int(get_jwt_identity())
    bookings = (
        Booking.query
        .filter_by(user_id=user_id)
        .order_by(Booking.created_at.desc())
        .all()
    )
    return jsonify({"bookings": [b.to_dict() for b in bookings]}), 200


@bookings_bp.route("/<int:booking_id>", methods=["GET"])
@jwt_required()
def get_booking(booking_id):
    """Get a single booking (owner only)."""
    user_id = int(get_jwt_identity())
    booking = Booking.query.filter_by(id=booking_id, user_id=user_id).first_or_404()
    return jsonify({"booking": booking.to_dict()}), 200

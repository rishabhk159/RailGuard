"""
RailGuard - Geo Routes
Handles GPS location checks against railway track database.

Endpoints:
  POST /api/geo/check-location
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..extensions import db
from ..models.railway_track import RailwayTrack
from ..models.verification_log import VerificationLog
from ..utils.geo import find_nearest_track_distance, check_user_status

geo_bp = Blueprint("geo", __name__)


@geo_bp.route("/check-location", methods=["POST"])
@jwt_required()
def check_location():
    """
    Accepts user GPS coordinates, computes distance to nearest railway track,
    and returns user status ('allowed' or 'restricted').
    Also logs the check to verification_logs table.
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid JSON"}), 400

    try:
        user_lat = float(data["latitude"])
        user_lon = float(data["longitude"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Valid 'latitude' and 'longitude' are required"}), 422

    # Load all track points, ordered by track name and id to keep segments sequential
    tracks = RailwayTrack.query.order_by(RailwayTrack.track_name, RailwayTrack.id).all()

    # Group points by track name
    grouped_tracks = {}
    for t in tracks:
        if t.track_name not in grouped_tracks:
            grouped_tracks[t.track_name] = []
        grouped_tracks[t.track_name].append((t.latitude, t.longitude))

    track_polylines = list(grouped_tracks.values())

    # Calculate nearest distance to segment
    distance = find_nearest_track_distance(user_lat, user_lon, track_polylines)
    status = check_user_status(distance)

    # Log the check
    user_id = int(get_jwt_identity())
    log = VerificationLog(
        user_id=user_id,
        latitude=user_lat,
        longitude=user_lon,
        distance_from_track=distance if distance != float("inf") else 99999.0,
        user_status=status,
        qr_verified=False,
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        "status": status,
        "distance_meters": round(distance, 2) if distance != float("inf") else None,
        "restricted": status == "restricted",
        "log_id": log.id,
    }), 200


@geo_bp.route("/tracks", methods=["GET"])
def get_tracks():
    """Return all railway track points (public, for map display)."""
    tracks = RailwayTrack.query.all()
    return jsonify({"tracks": [t.to_dict() for t in tracks]}), 200

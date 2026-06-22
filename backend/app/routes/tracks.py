"""
RailGuard - Railway Tracks Routes
Allows admins to manage track data; public GET for map display.

Endpoints:
  GET    /api/tracks/       - List all track points
  POST   /api/tracks/       - Add a track point (admin)
  DELETE /api/tracks/<id>   - Delete a track point (admin)
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models.railway_track import RailwayTrack
from ..utils.decorators import admin_required

tracks_bp = Blueprint("tracks", __name__)


@tracks_bp.route("/", methods=["GET"])
def list_tracks():
    """Return all track points grouped by track_name."""
    tracks = RailwayTrack.query.order_by(RailwayTrack.track_name, RailwayTrack.id).all()

    # Group by track_name for frontend convenience
    grouped: dict = {}
    for t in tracks:
        if t.track_name not in grouped:
            grouped[t.track_name] = []
        grouped[t.track_name].append({"lat": t.latitude, "lon": t.longitude, "id": t.id})

    return jsonify({
        "tracks": [t.to_dict() for t in tracks],
        "grouped": grouped,
    }), 200


@tracks_bp.route("/", methods=["POST"])
@admin_required
def add_track():
    """Admin: add a single track coordinate point."""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid JSON"}), 400

    try:
        lat = float(data["latitude"])
        lon = float(data["longitude"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Valid 'latitude' and 'longitude' required"}), 422

    track_name = data.get("track_name", "Unnamed Track").strip()

    point = RailwayTrack(latitude=lat, longitude=lon, track_name=track_name)
    db.session.add(point)
    db.session.commit()

    return jsonify({"message": "Track point added", "track": point.to_dict()}), 201


@tracks_bp.route("/<int:track_id>", methods=["DELETE"])
@admin_required
def delete_track(track_id):
    """Admin: delete a track coordinate point."""
    point = RailwayTrack.query.get_or_404(track_id)
    db.session.delete(point)
    db.session.commit()
    return jsonify({"message": "Track point deleted"}), 200

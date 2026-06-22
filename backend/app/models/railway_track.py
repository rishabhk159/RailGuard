"""
RailGuard - Railway Track Model
Stores individual GPS coordinate points along railway tracks.
Each row is one point; points with the same track_name form a polyline.
"""

from ..extensions import db


class RailwayTrack(db.Model):
    __tablename__ = "railway_tracks"

    id = db.Column(db.Integer, primary_key=True)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    track_name = db.Column(db.String(100), nullable=False, index=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "track_name": self.track_name,
        }

    def __repr__(self) -> str:
        return f"<RailwayTrack {self.track_name} ({self.latitude}, {self.longitude})>"

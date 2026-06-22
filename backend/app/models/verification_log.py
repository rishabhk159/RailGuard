"""
RailGuard - Verification Log Model
Records each geo-check event: user location, distance to track, and QR result.
"""

from datetime import datetime, timezone
from ..extensions import db


class VerificationLog(db.Model):
    __tablename__ = "verification_logs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    distance_from_track = db.Column(db.Float, nullable=False)  # in meters
    user_status = db.Column(db.String(20), nullable=False)  # 'allowed' | 'restricted'
    qr_verified = db.Column(db.Boolean, default=False)
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "distance_from_track": round(self.distance_from_track, 2),
            "user_status": self.user_status,
            "qr_verified": self.qr_verified,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
        }

    def __repr__(self) -> str:
        return f"<VerificationLog user={self.user_id} status={self.user_status}>"

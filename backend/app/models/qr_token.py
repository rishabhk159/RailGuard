"""
RailGuard - QR Token Model
Stores dynamically generated QR tokens with expiry and usage tracking.
"""

from datetime import datetime, timezone
from ..extensions import db


class QRToken(db.Model):
    __tablename__ = "qr_tokens"

    id = db.Column(db.Integer, primary_key=True)
    token = db.Column(db.String(255), unique=True, nullable=False, index=True)
    station_id = db.Column(db.String(100), nullable=False)
    expiry_time = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, default=False)
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def is_valid(self) -> bool:
        """Returns True if token is not used and not expired."""
        now = datetime.now(timezone.utc)
        expiry = self.expiry_time
        # Make expiry timezone-aware if naive
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)
        return not self.used and expiry > now

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "token": self.token,
            "station_id": self.station_id,
            "expiry_time": self.expiry_time.isoformat() if self.expiry_time else None,
            "used": self.used,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self) -> str:
        return f"<QRToken {self.token[:8]}... used={self.used}>"

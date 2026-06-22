"""
RailGuard - Booking Model
Stores ticket booking requests with status tracking.
"""

from datetime import datetime, timezone
from ..extensions import db


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    source_station = db.Column(db.String(150), nullable=False)
    destination_station = db.Column(db.String(150), nullable=False)
    journey_date = db.Column(db.Date, nullable=False)
    passenger_name = db.Column(db.String(150), nullable=False)
    booking_status = db.Column(
        db.String(20), default="confirmed", nullable=False
    )  # 'confirmed' | 'denied' | 'pending'
    qr_verified = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "source_station": self.source_station,
            "destination_station": self.destination_station,
            "journey_date": self.journey_date.isoformat() if self.journey_date else None,
            "passenger_name": self.passenger_name,
            "booking_status": self.booking_status,
            "qr_verified": self.qr_verified,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self) -> str:
        return f"<Booking {self.id} - {self.booking_status}>"

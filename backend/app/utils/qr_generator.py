"""
RailGuard - QR Generator Utility
Creates dynamic QR codes with JSON payload: station_id, token, expiry_time.
Token is a UUID, valid for 60 seconds.
"""

import uuid
import json
import base64
from io import BytesIO
from datetime import datetime, timezone, timedelta

import qrcode


QR_EXPIRY_SECONDS = 60  # QR codes expire after 60 seconds


def generate_qr_token(station_id: str) -> dict:
    """
    Generate a new QR token payload.

    :param station_id: The station identifier for the QR code
    :returns: dict with token, station_id, expiry_time (as ISO string)
    """
    token = str(uuid.uuid4())
    expiry = datetime.now(timezone.utc) + timedelta(seconds=QR_EXPIRY_SECONDS)

    return {
        "station_id": station_id,
        "token": token,
        "expiry_time": expiry.isoformat(),
    }


def build_qr_image_base64(payload: dict) -> str:
    """
    Generate a QR code PNG image from a dict payload.
    Returns the image as a base64-encoded string (data URI ready).

    :param payload: dict to encode as JSON into the QR
    :returns: base64 string of the PNG image
    """
    json_data = json.dumps(payload)

    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(json_data)
    qr.make(fit=True)

    img = qr.make_image(fill_color="#0f172a", back_color="#f8fafc")
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)

    encoded = base64.b64encode(buffer.read()).decode("utf-8")
    return f"data:image/png;base64,{encoded}"

"""
RailGuard - Custom Decorators
JWT-based route protection decorators.
"""

from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from ..models.user import User


def admin_required(fn):
    """
    Decorator that requires the authenticated user to have role='admin'.
    Must be used on routes already protected by @jwt_required() or after
    calling verify_jwt_in_request().
    """
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)

        if not user or user.role != "admin":
            return jsonify({"error": "Admin access required"}), 403

        return fn(*args, **kwargs)

    return wrapper

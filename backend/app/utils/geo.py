"""
RailGuard - Geo Utility
Haversine formula to calculate distance between two GPS coordinates.
Used to determine if a user is within the restricted zone of a railway track.
"""

import math
from typing import List, Tuple

# Threshold in meters — users within this distance are "restricted"
TRACK_RESTRICTION_RADIUS_METERS = 100.0


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate great-circle distance between two points on Earth using Haversine formula.
    Returns distance in meters.
    """
    R = 6_371_000  # Earth's radius in meters

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)

    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def distance_to_segment(
    lat_p: float, lon_p: float, lat_a: float, lon_a: float, lat_b: float, lon_b: float
) -> float:
    """
    Calculate the shortest distance from point P to line segment AB.
    Project coordinate to local meter projection and find projection parameter t.
    """
    lat_mid = math.radians((lat_a + lat_b) / 2.0)
    cos_lat = math.cos(lat_mid)
    
    # Simple equirectangular projection to meters for local distance check
    m_per_deg_lat = 111139.0
    m_per_deg_lon = 111139.0 * cos_lat
    
    ax = lon_a * m_per_deg_lon
    ay = lat_a * m_per_deg_lat
    bx = lon_b * m_per_deg_lon
    by = lat_b * m_per_deg_lat
    px = lon_p * m_per_deg_lon
    py = lat_p * m_per_deg_lat
    
    abx = bx - ax
    aby = by - ay
    apx = px - ax
    apy = py - ay
    
    ab_len_sq = abx * abx + aby * aby
    if ab_len_sq == 0:
        return haversine_distance(lat_p, lon_p, lat_a, lon_a)
        
    t = (apx * abx + apy * aby) / ab_len_sq
    t = max(0.0, min(1.0, t))
    
    closest_lat = lat_a + t * (lat_b - lat_a)
    closest_lon = lon_a + t * (lon_b - lon_a)
    
    return haversine_distance(lat_p, lon_p, closest_lat, closest_lon)


def find_nearest_track_distance(
    user_lat: float,
    user_lon: float,
    track_polylines: List[List[Tuple[float, float]]],
) -> float:
    """
    Find the shortest distance (in meters) from a user's GPS location
    to any line segment in the list of railway track polylines.
    """
    if not track_polylines:
        return float("inf")

    min_distance = float("inf")
    for polyline in track_polylines:
        for i in range(len(polyline) - 1):
            lat_a, lon_a = polyline[i]
            lat_b, lon_b = polyline[i+1]
            dist = distance_to_segment(user_lat, user_lon, lat_a, lon_a, lat_b, lon_b)
            if dist < min_distance:
                min_distance = dist

    return min_distance


def check_user_status(distance_meters: float) -> str:
    """
    Returns 'restricted' if user is within TRACK_RESTRICTION_RADIUS_METERS
    of any track point, otherwise 'allowed'.
    """
    if distance_meters <= TRACK_RESTRICTION_RADIUS_METERS:
        return "restricted"
    return "allowed"

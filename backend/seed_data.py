"""
RailGuard - Database Seed Script
Populates the database with default users, bookings, and railway track coordinate points.
Loads track data dynamically from backend/app/data/railway_tracks.json (fetched from OSM).
"""

import sys
import os
import json
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.booking import Booking
from app.models.railway_track import RailwayTrack

def seed():
    app = create_app()
    with app.app_context():
        print("Dropping existing data...")
        db.drop_all()
        db.create_all()

        # ── Users ──────────────────────────────────────────────────────────────
        print("Seeding users...")
        admin = User(
            full_name="Admin RailGuard",
            email="admin@railguard.com",
            phone="9000000000",
            role="admin",
        )
        admin.set_password("Admin@123")

        u1 = User(full_name="Rahul Kumar", email="rahul@example.com", phone="9111111111")
        u1.set_password("Test@1234")

        u2 = User(full_name="Priya Sharma", email="priya@example.com", phone="9222222222")
        u2.set_password("Test@1234")

        u3 = User(full_name="Amit Singh", email="amit@example.com", phone="9333333333")
        u3.set_password("Test@1234")

        db.session.add_all([admin, u1, u2, u3])
        db.session.commit()
        print(f"  [OK] Created {User.query.count()} users")

        # ── Railway Track Coordinates ──────────────────────────────────────────
        json_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'app', 'data', 'railway_tracks.json')
        
        if os.path.exists(json_path):
            print(f"Loading track data from {json_path}...")
            with open(json_path, 'r', encoding='utf-8') as f:
                osm_tracks = json.load(f)
            
            print(f"  Loaded {len(osm_tracks)} track segments. Preparing database insertion...")
            tracks_to_add = []
            point_count = 0
            for track in osm_tracks:
                name = track.get('name', 'Unnamed Line')
                coords = track.get('coords', [])
                for lat, lon in coords:
                    tracks_to_add.append(RailwayTrack(
                        latitude=lat, longitude=lon, track_name=name
                    ))
                    point_count += 1
            
            print(f"  Adding {point_count} coordinate points to DB session...")
            # Batch insertion in chunks of 5000 points
            chunk_size = 5000
            for i in range(0, len(tracks_to_add), chunk_size):
                chunk = tracks_to_add[i:i + chunk_size]
                db.session.add_all(chunk)
                db.session.flush()
                print(f"  Seeded {min(i + chunk_size, len(tracks_to_add))}/{len(tracks_to_add)} points...")
            
            db.session.commit()
            print(f"  [OK] Created {RailwayTrack.query.count()} track points from JSON")
        else:
            print("Warning: JSON track data not found! Seeding fallback sample tracks...")
            # Fallback sample track coordinates
            fallback_track_points = [
                (25.6005866, 85.1303793),
                (25.6012764, 85.1327578),
                (25.6015226, 85.1340021),
                (25.6016260, 85.1343725),
                (25.6018032, 85.1350095),
                (25.6018395, 85.1351315),
                (25.6020450, 85.1356946),
                (25.6027475, 85.1376508),
                (25.6037611, 85.1404729),
                (25.6039063, 85.1409289),
                (25.6039788, 85.1411636),
                (25.6040284, 85.1413621),
                (25.6039480, 85.1412051),
                (25.6042497, 85.1431163),
                (25.6043497, 85.1445668)
            ]
            for lat, lon in fallback_track_points:
                db.session.add(RailwayTrack(
                    latitude=lat, longitude=lon, track_name="Patna Junction Line"
                ))
            db.session.commit()
            print(f"  [OK] Created {RailwayTrack.query.count()} fallback track points")

        # ── Sample Bookings ───────────────────────────────────────────────────
        print("Seeding bookings...")
        bookings_data = [
            (u1.id, "Patna Junction", "New Delhi", date(2026, 7, 15), "Rahul Kumar", "confirmed", False),
            (u1.id, "Patna Junction", "Kolkata", date(2026, 7, 20), "Rahul Kumar", "confirmed", True),
            (u2.id, "Patna Sahib", "Mumbai", date(2026, 7, 18), "Priya Sharma", "confirmed", False),
            (u3.id, "Patna Junction", "Varanasi", date(2026, 7, 22), "Amit Singh", "denied", False),
            (u3.id, "Patna Sahib", "Gaya", date(2026, 7, 25), "Amit Singh", "confirmed", True),
        ]
        for uid, src, dst, jdate, pname, status, qr_ver in bookings_data:
            db.session.add(Booking(
                user_id=uid,
                source_station=src,
                destination_station=dst,
                journey_date=jdate,
                passenger_name=pname,
                booking_status=status,
                qr_verified=qr_ver,
            ))

        db.session.commit()
        print(f"  [OK] Created {Booking.query.count()} bookings")

        print("\nSeeding complete!")
        print("-" * 40)
        print("Admin login: admin@railguard.com / Admin@123")
        print("User login:  rahul@example.com / Test@1234")
        print("-" * 40)


if __name__ == "__main__":
    seed()

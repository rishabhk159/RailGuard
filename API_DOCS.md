# RailGuard — API Documentation

Base URL: `http://localhost:5000/api`  
All protected routes require: `Authorization: Bearer <jwt_token>`

---

## Authentication

### POST `/auth/register`
Register a new user.

**Request:**
```json
{
  "full_name": "Rahul Kumar",
  "email": "rahul@example.com",
  "phone": "9111111111",
  "password": "Test@1234"
}
```
**Response 201:**
```json
{
  "message": "Registration successful",
  "token": "<jwt>",
  "user": { "id": 2, "full_name": "Rahul Kumar", "email": "rahul@example.com", "role": "user" }
}
```

---

### POST `/auth/login`
Authenticate user.

**Request:**
```json
{ "email": "rahul@example.com", "password": "Test@1234" }
```
**Response 200:**
```json
{ "token": "<jwt>", "user": { "id": 2, "full_name": "Rahul Kumar", ... } }
```

---

### GET `/auth/me` 🔒
Get current user profile.

**Response 200:**
```json
{ "user": { "id": 2, "full_name": "Rahul Kumar", "email": "...", "role": "user" } }
```

---

## Geo-Fencing

### POST `/geo/check-location` 🔒
Check if user is within 100m of a railway track.

**Request:**
```json
{ "latitude": 25.6108, "longitude": 85.1415 }
```
**Response 200:**
```json
{
  "status": "restricted",
  "distance_meters": 42.3,
  "restricted": true,
  "log_id": 15
}
```
> `status` is `"allowed"` or `"restricted"`

---

### GET `/geo/tracks`
Get all track points (public).

**Response 200:**
```json
{ "tracks": [{ "id": 1, "latitude": 25.61, "longitude": 85.14, "track_name": "Patna Junction Line" }] }
```

---

## QR Verification

### POST `/qr/generate` 🔒 (Admin only)
Generate a dynamic QR code for a station.

**Request:**
```json
{ "station_id": "PATNA_JN" }
```
**Response 201:**
```json
{
  "token": "550e8400-e29b-41d4-a716-446655440000",
  "station_id": "PATNA_JN",
  "expiry_time": "2026-06-12T08:01:00+00:00",
  "qr_image": "data:image/png;base64,..."
}
```

---

### POST `/qr/validate` 🔒
Validate a scanned QR token.

**Request:**
```json
{ "token": "550e8400-e29b-41d4-a716-446655440000", "log_id": 15 }
```
**Response 200:**
```json
{ "message": "QR verification successful", "station_id": "PATNA_JN", "booking_unlocked": true }
```
**Error 410:** `{ "error": "QR token is expired or already used" }`

---

### GET `/qr/list` 🔒 (Admin only)
List last 100 QR tokens.

---

## Bookings

### POST `/bookings/` 🔒
Create a ticket booking.

**Request:**
```json
{
  "source_station": "Patna Junction",
  "destination_station": "New Delhi",
  "journey_date": "2026-07-15",
  "passenger_name": "Rahul Kumar",
  "near_track": true,
  "qr_token": "550e8400-..."
}
```
**Response 201:**
```json
{
  "message": "Booking confirmed!",
  "booking": { "id": 6, "booking_status": "confirmed", "qr_verified": true, ... }
}
```
**If near track and no QR:**
```json
{ "error": "QR verification required...", "qr_required": true }
```

---

### GET `/bookings/` 🔒
List current user's bookings.

### GET `/bookings/<id>` 🔒
Get single booking.

---

## Tracks (Admin)

### GET `/tracks/`
List all track points (grouped by track_name).

### POST `/tracks/` 🔒 (Admin)
Add a track point.
```json
{ "latitude": 25.62, "longitude": 85.15, "track_name": "Patna Sahib Line" }
```

### DELETE `/tracks/<id>` 🔒 (Admin)
Delete a track point.

---

## Admin

### GET `/admin/users` 🔒 (Admin)
List all users.

### PUT `/admin/users/<id>/role` 🔒 (Admin)
Update user role.
```json
{ "role": "admin" }
```

### GET `/admin/bookings` 🔒 (Admin)
All bookings with user details.

### GET `/admin/logs` 🔒 (Admin)
Last 200 verification logs.

### GET `/admin/analytics` 🔒 (Admin)
Dashboard statistics summary.

---

## Error Codes

| Code | Meaning |
|------|---------|
| 400  | Bad request / invalid JSON |
| 401  | Unauthorized (invalid or missing JWT) |
| 403  | Forbidden (admin required) |
| 404  | Resource not found |
| 409  | Conflict (email already exists) |
| 410  | Gone (QR expired/used) |
| 422  | Validation error |

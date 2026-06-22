# RailGuard 🚆

> Smart railway ticket validation system with GPS geo-fencing and dynamic QR verification.

**Final Year Project** — Proof of concept for preventing unsafe ticket bookings near railway tracks.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS v3 |
| Backend | Python Flask + Flask-JWT-Extended |
| Database | MySQL 8.x |
| Maps | Leaflet + OpenStreetMap (CartoDB dark tiles) |
| Auth | JWT (24h expiry) + bcrypt passwords |
| QR | `qrcode[pil]` library — base64 PNG output |

---

## Prerequisites

- **Node.js** v18+ and npm
- **Python** 3.10+
- **MySQL** 8.x running locally

---

## Installation

### 1. Clone / Navigate to project

```bash
cd d:\RailGuard
```

### 2. Create MySQL Database

```sql
mysql -u root -p < schema.sql
```

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env with your MySQL credentials

# Seed database (optional but recommended)
python seed_data.py

# Start Flask server
python run.py
```
Backend runs on: **http://localhost:5000**

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```
Frontend runs on: **http://localhost:5173**

---

## Default Credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@railguard.com | Admin@123 |
| User | rahul@example.com | Test@1234 |
| User | priya@example.com | Test@1234 |

---

## Project Structure

```
RailGuard/
├── backend/
│   ├── app/
│   │   ├── __init__.py        # Flask factory
│   │   ├── config.py          # Environment config
│   │   ├── extensions.py      # SQLAlchemy, JWT, CORS instances
│   │   ├── models/            # SQLAlchemy models
│   │   │   ├── user.py
│   │   │   ├── booking.py
│   │   │   ├── railway_track.py
│   │   │   ├── qr_token.py
│   │   │   └── verification_log.py
│   │   ├── routes/            # Flask blueprints
│   │   │   ├── auth.py        # Register, Login, /me
│   │   │   ├── geo.py         # Location check
│   │   │   ├── qr.py          # QR generate & validate
│   │   │   ├── bookings.py    # Ticket CRUD
│   │   │   ├── tracks.py      # Track data CRUD
│   │   │   └── admin.py       # Admin endpoints
│   │   └── utils/
│   │       ├── geo.py         # Haversine formula
│   │       ├── qr_generator.py # QR code builder
│   │       └── decorators.py  # @admin_required
│   ├── seed_data.py
│   ├── run.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/axios.js       # Axios + JWT interceptor
│       ├── context/AuthContext.jsx
│       ├── components/        # Navbar, Map, QRScanner, etc.
│       └── pages/             # Home, Login, Register, Dashboard,
│                              # BookTicket, QRVerification, MapPage
│                              # admin/ (6 sub-pages)
├── schema.sql
├── API_DOCS.md
└── README.md
```

---

## Core Workflow

```
User → Book Ticket
         ↓
    GPS Check (POST /api/geo/check-location)
         ↓
  distance < 100m?
    YES → Restricted
           ↓
       Scan QR Code
           ↓
       POST /api/qr/validate
           ↓
       Token valid? → YES → Booking unlocked
                   → NO  → Booking denied
    NO  → Allowed → Booking proceeds directly
         ↓
    POST /api/bookings/
         ↓
    Booking confirmed ✅
```

---

## Sample Track Data (seeded)

**Track 1: Patna Junction Line** — 14 coordinate points  
Start: `25.6100, 85.1400` → End: `25.6165, 85.1585`

**Track 2: Patna Sahib Line** — 14 coordinate points  
Start: `25.6200, 85.1500` → End: `25.6265, 85.1695`

---

## Security Features

- 🔐 bcrypt password hashing (salt factor 12)
- 🎫 JWT tokens (24h expiry, stored in localStorage)
- 🕒 QR tokens expire in 60 seconds and are single-use
- 🛡️ Admin routes protected by `@admin_required` decorator
- ✅ Input validation on all endpoints
- 🌐 CORS restricted to frontend origin only

---

## Environment Variables

```env
FLASK_ENV=development
SECRET_KEY=<your-secret>
JWT_SECRET_KEY=<your-jwt-secret>
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<your-password>
DB_NAME=railguard_db
FRONTEND_URL=http://localhost:5173
```

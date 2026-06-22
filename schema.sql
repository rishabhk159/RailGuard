-- ============================================================
-- RailGuard - MySQL Database Schema
-- Run: mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS railguard_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE railguard_db;

-- ── Users ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(150) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(20)  NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'user'  COMMENT 'user | admin',
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role  (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Railway Tracks ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS railway_tracks (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    latitude   DOUBLE NOT NULL,
    longitude  DOUBLE NOT NULL,
    track_name VARCHAR(100) NOT NULL,
    INDEX idx_track_name (track_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── QR Tokens ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS qr_tokens (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    token       VARCHAR(255) NOT NULL UNIQUE,
    station_id  VARCHAR(100) NOT NULL,
    expiry_time DATETIME     NOT NULL,
    used        TINYINT(1)   NOT NULL DEFAULT 0,
    created_by  INT          NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_token  (token),
    INDEX idx_used   (used)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Bookings ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    user_id              INT          NOT NULL,
    source_station       VARCHAR(150) NOT NULL,
    destination_station  VARCHAR(150) NOT NULL,
    journey_date         DATE         NOT NULL,
    passenger_name       VARCHAR(150) NOT NULL,
    booking_status       VARCHAR(20)  NOT NULL DEFAULT 'confirmed' COMMENT 'confirmed | denied | pending',
    qr_verified          TINYINT(1)   NOT NULL DEFAULT 0,
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_status  (booking_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Verification Logs ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS verification_logs (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    user_id             INT          NOT NULL,
    latitude            DOUBLE       NOT NULL,
    longitude           DOUBLE       NOT NULL,
    distance_from_track DOUBLE       NOT NULL COMMENT 'Distance in meters',
    user_status         VARCHAR(20)  NOT NULL COMMENT 'allowed | restricted',
    qr_verified         TINYINT(1)   NOT NULL DEFAULT 0,
    timestamp           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id    (user_id),
    INDEX idx_user_status (user_status),
    INDEX idx_timestamp  (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

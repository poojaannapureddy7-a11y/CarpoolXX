-- ==============================================================================
-- CARPOOLX - Smart, Intelligent and Database-Driven Ride-Sharing Platform
-- DBMS Academic Project & Production Relational Schema
-- Database Name: carpoolx
-- Target RDBMS: MySQL 8.0+ / InnoDB Engine (ACID Compliant)
-- Primary Location: Bengaluru, Karnataka, India
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS carpoolx
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE carpoolx;

-- Disable foreign key checks during schema creation
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------------------------
-- 1. USERS TABLE
-- Core identity table for all platform actors (Passenger, Driver, Admin, Coordinator)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('passenger', 'driver', 'admin', 'coordinator') NOT NULL DEFAULT 'passenger',
  avatar_url VARCHAR(255) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  rating DECIMAL(3, 2) DEFAULT 5.00,
  total_rides_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 2. PASSENGERS TABLE (1-to-1 extension of users for passenger-specific preferences)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS passengers;
CREATE TABLE passengers (
  passenger_id INT PRIMARY KEY,
  emergency_contact VARCHAR(20) NULL,
  preferred_payment_mode ENUM('upi', 'card', 'wallet', 'cash') DEFAULT 'upi',
  corporate_domain VARCHAR(100) NULL,
  total_spent DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  carbon_saved_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_passenger_user FOREIGN KEY (passenger_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 3. DRIVERS TABLE (1-to-1 extension of users for driver credentials)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS drivers;
CREATE TABLE drivers (
  driver_id INT PRIMARY KEY,
  license_number VARCHAR(50) NOT NULL UNIQUE,
  license_expiry DATE NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  total_earnings DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  pending_settlement DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  acceptance_rate DECIMAL(5, 2) NOT NULL DEFAULT 98.50,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_driver_user FOREIGN KEY (driver_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 4. VEHICLES TABLE
-- Motor vehicles registered by drivers for carpooling
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS vehicles;
CREATE TABLE vehicles (
  vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
  driver_id INT NOT NULL,
  make_model VARCHAR(100) NOT NULL,
  registration_number VARCHAR(30) NOT NULL UNIQUE,
  vehicle_type ENUM('sedan', 'suv', 'hatchback', 'ev_crossover') NOT NULL DEFAULT 'ev_crossover',
  fuel_type ENUM('electric', 'petrol', 'diesel', 'cng') NOT NULL DEFAULT 'electric',
  color VARCHAR(40) NOT NULL DEFAULT 'Silver',
  total_capacity INT NOT NULL CHECK (total_capacity BETWEEN 1 AND 8),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vehicle_driver FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
  INDEX idx_vehicle_driver (driver_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 5. RIDES TABLE
-- Published carpool journeys initiated by drivers
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS rides;
CREATE TABLE rides (
  ride_id INT AUTO_INCREMENT PRIMARY KEY,
  driver_id INT NOT NULL,
  vehicle_id INT NOT NULL,
  origin_name VARCHAR(150) NOT NULL,
  origin_lat DECIMAL(10, 7) NOT NULL,
  origin_lng DECIMAL(10, 7) NOT NULL,
  destination_name VARCHAR(150) NOT NULL,
  destination_lat DECIMAL(10, 7) NOT NULL,
  destination_lng DECIMAL(10, 7) NOT NULL,
  departure_time DATETIME NOT NULL,
  estimated_arrival DATETIME NOT NULL,
  estimated_distance_km DECIMAL(6, 2) NOT NULL,
  estimated_duration_min INT NOT NULL,
  total_seats INT NOT NULL CHECK (total_seats BETWEEN 1 AND 8),
  available_seats INT NOT NULL CHECK (available_seats >= 0),
  fare_per_seat DECIMAL(8, 2) NOT NULL CHECK (fare_per_seat >= 0),
  status ENUM('active', 'completed', 'cancelled', 'in_transit') NOT NULL DEFAULT 'active',
  corridor_name VARCHAR(100) DEFAULT 'Bengaluru Urban Corridor',
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ride_driver FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
  CONSTRAINT fk_ride_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT,
  CONSTRAINT chk_available_seats CHECK (available_seats <= total_seats),
  INDEX idx_rides_status_time (status, departure_time),
  INDEX idx_rides_origin_dest (origin_name, destination_name)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 6. RIDE_STOPS TABLE
-- Intermediate pick-up / drop-off waypoints along a corridor
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS ride_stops;
CREATE TABLE ride_stops (
  stop_id INT AUTO_INCREMENT PRIMARY KEY,
  ride_id INT NOT NULL,
  stop_name VARCHAR(150) NOT NULL,
  stop_order INT NOT NULL,
  stop_lat DECIMAL(10, 7) NOT NULL,
  stop_lng DECIMAL(10, 7) NOT NULL,
  estimated_stop_time DATETIME NOT NULL,
  fare_from_origin DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stop_ride FOREIGN KEY (ride_id) REFERENCES rides(ride_id) ON DELETE CASCADE,
  INDEX idx_stop_ride (ride_id, stop_order)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 7. BOOKINGS TABLE
-- Seat reservations made by passengers
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS bookings;
CREATE TABLE bookings (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  ride_id INT NOT NULL,
  passenger_id INT NOT NULL,
  seats_booked INT NOT NULL DEFAULT 1 CHECK (seats_booked > 0),
  pickup_point VARCHAR(150) NOT NULL,
  dropoff_point VARCHAR(150) NOT NULL,
  total_fare DECIMAL(8, 2) NOT NULL CHECK (total_fare >= 0),
  status ENUM('pending', 'confirmed', 'rejected', 'cancelled', 'completed') NOT NULL DEFAULT 'confirmed',
  booking_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cancellation_reason VARCHAR(255) NULL,
  cancelled_at DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_ride FOREIGN KEY (ride_id) REFERENCES rides(ride_id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_passenger FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id) ON DELETE CASCADE,
  INDEX idx_booking_passenger (passenger_id),
  INDEX idx_booking_ride (ride_id),
  INDEX idx_booking_status (status)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 8. TRANSACTIONS TABLE
-- Financial ledger tracking fare debits, driver payouts, and cancellations
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (
  transaction_id VARCHAR(64) PRIMARY KEY,
  booking_id INT NOT NULL,
  passenger_id INT NOT NULL,
  driver_id INT NOT NULL,
  amount DECIMAL(8, 2) NOT NULL CHECK (amount >= 0),
  payment_method ENUM('upi', 'card', 'wallet', 'cash', 'simulated_instant') NOT NULL DEFAULT 'upi',
  payment_status ENUM('success', 'pending', 'refunded', 'failed') NOT NULL DEFAULT 'success',
  gateway_reference VARCHAR(100) NOT NULL,
  transaction_type ENUM('fare_payment', 'cancellation_refund', 'driver_payout') NOT NULL DEFAULT 'fare_payment',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tx_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
  CONSTRAINT fk_tx_passenger FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id) ON DELETE CASCADE,
  CONSTRAINT fk_tx_driver FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
  INDEX idx_tx_booking (booking_id),
  INDEX idx_tx_status (payment_status)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 9. CARPOOL_GROUPS & CARPOOL_MEMBERS (Managed by Coordinators)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS carpool_groups;
CREATE TABLE carpool_groups (
  group_id INT AUTO_INCREMENT PRIMARY KEY,
  group_name VARCHAR(120) NOT NULL,
  corridor_name VARCHAR(100) NOT NULL,
  coordinator_id INT NULL,
  ride_id INT NOT NULL,
  status ENUM('forming', 'active', 'completed', 'disbanded') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_group_coordinator FOREIGN KEY (coordinator_id) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_group_ride FOREIGN KEY (ride_id) REFERENCES rides(ride_id) ON DELETE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS carpool_members;
CREATE TABLE carpool_members (
  member_id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  passenger_id INT NOT NULL,
  seats INT NOT NULL DEFAULT 1,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_member_group FOREIGN KEY (group_id) REFERENCES carpool_groups(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_member_passenger FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id) ON DELETE CASCADE,
  UNIQUE KEY uq_group_passenger (group_id, passenger_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 10. NOTIFICATIONS TABLE
-- Real-time notification log for users
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS notifications;
CREATE TABLE notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('booking_confirmed', 'booking_cancelled', 'seat_request', 'ride_update', 'payment_success', 'system_alert') NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_notif_user_unread (user_id, is_read)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 11. ISSUE_REPORTS TABLE
-- Operational complaints and coordination tickets managed by Carpool Coordinators
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS issue_reports;
CREATE TABLE issue_reports (
  issue_id INT AUTO_INCREMENT PRIMARY KEY,
  reporter_id INT NOT NULL,
  ride_id INT NULL,
  booking_id INT NULL,
  category ENUM('driver_delay', 'passenger_no_show', 'route_deviation', 'overbooking_conflict', 'vehicle_condition', 'billing_issue') NOT NULL,
  severity ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
  status ENUM('open', 'investigating', 'resolved', 'closed') NOT NULL DEFAULT 'open',
  description TEXT NOT NULL,
  assigned_coordinator_id INT NULL,
  resolution_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  CONSTRAINT fk_issue_reporter FOREIGN KEY (reporter_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_issue_coordinator FOREIGN KEY (assigned_coordinator_id) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 12. AUDIT_LOGS TABLE
-- Security and compliance audit trail
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS audit_logs;
CREATE TABLE audit_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(50) NOT NULL,
  ip_address VARCHAR(45) DEFAULT '127.0.0.1',
  details JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_action (action),
  INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

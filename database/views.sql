-- ==============================================================================
-- CARPOOLX - Relational Database Views
-- Demonstrating SQL abstraction, multi-table joins, and aggregate reporting
-- ==============================================================================

USE carpoolx;

-- ------------------------------------------------------------------------------
-- VIEW 1: ACTIVE RIDES WITH DRIVER & VEHICLE DETAILS
-- Used by Passenger Ride Search & Carpool Coordinator Matching Engine
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS view_active_rides;
CREATE VIEW view_active_rides AS
SELECT 
  r.ride_id,
  r.origin_name,
  r.origin_lat,
  r.origin_lng,
  r.destination_name,
  r.destination_lat,
  r.destination_lng,
  r.departure_time,
  r.estimated_arrival,
  r.estimated_distance_km,
  r.estimated_duration_min,
  r.total_seats,
  r.available_seats,
  r.fare_per_seat,
  r.status AS ride_status,
  r.corridor_name,
  r.notes,
  -- Driver profile details
  u.user_id AS driver_user_id,
  u.full_name AS driver_name,
  u.phone AS driver_phone,
  u.rating AS driver_rating,
  u.total_rides_count AS driver_completed_trips,
  d.acceptance_rate,
  -- Vehicle details
  v.vehicle_id,
  v.make_model AS vehicle_model,
  v.registration_number,
  v.vehicle_type,
  v.fuel_type,
  v.color AS vehicle_color
FROM rides r
INNER JOIN drivers d ON r.driver_id = d.driver_id
INNER JOIN users u ON d.driver_id = u.user_id
INNER JOIN vehicles v ON r.vehicle_id = v.vehicle_id
WHERE r.status = 'active' AND r.available_seats > 0;

-- ------------------------------------------------------------------------------
-- VIEW 2: COMPREHENSIVE BOOKING DETAILS
-- Used by Admin Audit, Coordinator Monitoring, and Passenger Receipts
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS view_booking_details;
CREATE VIEW view_booking_details AS
SELECT 
  b.booking_id,
  b.seats_booked,
  b.pickup_point,
  b.dropoff_point,
  b.total_fare,
  b.status AS booking_status,
  b.booking_time,
  b.cancellation_reason,
  -- Passenger details
  u_pass.user_id AS passenger_id,
  u_pass.full_name AS passenger_name,
  u_pass.email AS passenger_email,
  u_pass.phone AS passenger_phone,
  p.corporate_domain,
  -- Ride & Driver details
  r.ride_id,
  r.origin_name,
  r.destination_name,
  r.departure_time,
  r.corridor_name,
  u_drv.user_id AS driver_id,
  u_drv.full_name AS driver_name,
  u_drv.phone AS driver_phone,
  v.make_model AS vehicle_model,
  v.registration_number,
  -- Transaction linkage
  t.transaction_id,
  t.payment_method,
  t.payment_status
FROM bookings b
INNER JOIN passengers p ON b.passenger_id = p.passenger_id
INNER JOIN users u_pass ON p.passenger_id = u_pass.user_id
INNER JOIN rides r ON b.ride_id = r.ride_id
INNER JOIN drivers d ON r.driver_id = d.driver_id
INNER JOIN users u_drv ON d.driver_id = u_drv.user_id
INNER JOIN vehicles v ON r.vehicle_id = v.vehicle_id
LEFT JOIN transactions t ON b.booking_id = t.booking_id;

-- ------------------------------------------------------------------------------
-- VIEW 3: DRIVER EARNINGS AND OCCUPANCY SUMMARY
-- Used for Driver Dashboard financial settlement and analytics
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS view_driver_earnings_summary;
CREATE VIEW view_driver_earnings_summary AS
SELECT 
  d.driver_id,
  u.full_name AS driver_name,
  u.phone AS driver_phone,
  COUNT(DISTINCT r.ride_id) AS total_published_rides,
  SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed_rides,
  SUM(CASE WHEN r.status = 'active' THEN 1 ELSE 0 END) AS active_rides,
  COALESCE(SUM(b.seats_booked), 0) AS total_seats_sold,
  COALESCE(SUM(CASE WHEN b.status = 'confirmed' OR b.status = 'completed' THEN b.total_fare ELSE 0 END), 0.00) AS total_gross_fare,
  d.total_earnings AS settled_earnings,
  d.pending_settlement,
  u.rating AS driver_rating
FROM drivers d
INNER JOIN users u ON d.driver_id = u.user_id
LEFT JOIN rides r ON d.driver_id = r.driver_id
LEFT JOIN bookings b ON r.ride_id = b.ride_id
GROUP BY d.driver_id, u.full_name, u.phone, d.total_earnings, d.pending_settlement, u.rating;

-- ------------------------------------------------------------------------------
-- VIEW 4: MONTHLY CORRIDOR MOBILITY & ENVIRONMENTAL STATS
-- Used by Administrator control center for traffic and emissions reporting
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS view_corridor_monthly_stats;
CREATE VIEW view_corridor_monthly_stats AS
SELECT 
  r.corridor_name,
  COUNT(DISTINCT r.ride_id) AS total_rides_offered,
  COUNT(DISTINCT b.booking_id) AS total_bookings_placed,
  COALESCE(SUM(b.seats_booked), 0) AS shared_seats_filled,
  COALESCE(SUM(b.total_fare), 0.00) AS total_revenue_generated,
  -- Estimated Carbon Savings: ~0.15kg CO2 per passenger km shared
  ROUND(COALESCE(SUM(b.seats_booked * r.estimated_distance_km * 0.15), 0), 2) AS co2_reduction_kg,
  ROUND(AVG(r.estimated_duration_min), 1) AS avg_travel_time_min
FROM rides r
LEFT JOIN bookings b ON r.ride_id = b.ride_id AND b.status IN ('confirmed', 'completed')
GROUP BY r.corridor_name;

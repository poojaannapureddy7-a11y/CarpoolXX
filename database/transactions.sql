-- ==============================================================================
-- CARPOOLX - Safe Database Transaction Procedures & Workflows
-- ACID Implementation: Atomicity, Consistency, Isolation, Durability
-- ==============================================================================

USE carpoolx;

-- ------------------------------------------------------------------------------
-- PROCEDURE 1: SAFE SEAT RESERVATION WORKFLOW WITH PESSIMISTIC LOCKING
-- Prevents overbooking, race conditions, negative seat counts, and inconsistent ledgers.
-- ------------------------------------------------------------------------------
DELIMITER //

DROP PROCEDURE IF EXISTS sp_safe_book_ride //
CREATE PROCEDURE sp_safe_book_ride (
  IN p_passenger_id INT,
  IN p_ride_id INT,
  IN p_seats_requested INT,
  IN p_pickup VARCHAR(150),
  IN p_dropoff VARCHAR(150),
  IN p_payment_method VARCHAR(30),
  OUT p_booking_id INT,
  OUT p_status_code VARCHAR(20),
  OUT p_message VARCHAR(255)
)
proc_label: BEGIN
  DECLARE v_available_seats INT DEFAULT 0;
  DECLARE v_ride_status VARCHAR(20);
  DECLARE v_driver_id INT;
  DECLARE v_fare_per_seat DECIMAL(8, 2) DEFAULT 0.00;
  DECLARE v_total_fare DECIMAL(8, 2) DEFAULT 0.00;
  DECLARE v_txn_id VARCHAR(64);

  -- Declare SQL Exception Handler to guarantee rollback
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_booking_id = 0;
    SET p_status_code = 'SQL_ERROR';
    SET p_message = 'Database exception encountered. Transaction rolled back automatically.';
  END;

  -- 1. Input sanitization check
  IF p_seats_requested <= 0 THEN
    SET p_booking_id = 0;
    SET p_status_code = 'INVALID_SEATS';
    SET p_message = 'Requested seats must be greater than zero.';
    LEAVE proc_label;
  END IF;

  -- 2. START ACID TRANSACTION
  START TRANSACTION;

  -- 3. LOCK THE RIDE ROW USING SELECT ... FOR UPDATE (Pessimistic concurrency control)
  SELECT available_seats, status, driver_id, fare_per_seat
    INTO v_available_seats, v_ride_status, v_driver_id, v_fare_per_seat
    FROM rides
    WHERE ride_id = p_ride_id
    FOR UPDATE;

  -- 4. Check if ride exists
  IF v_ride_status IS NULL THEN
    ROLLBACK;
    SET p_booking_id = 0;
    SET p_status_code = 'RIDE_NOT_FOUND';
    SET p_message = 'Specified ride does not exist in system.';
    LEAVE proc_label;
  END IF;

  -- 5. Verify ride status is active
  IF v_ride_status <> 'active' THEN
    ROLLBACK;
    SET p_booking_id = 0;
    SET p_status_code = 'RIDE_INACTIVE';
    SET p_message = CONCAT('Ride is not open for bookings. Current status: ', v_ride_status);
    LEAVE proc_label;
  END IF;

  -- 6. Check driver cannot book their own ride
  IF v_driver_id = p_passenger_id THEN
    ROLLBACK;
    SET p_booking_id = 0;
    SET p_status_code = 'SELF_BOOKING';
    SET p_message = 'Drivers cannot book seats on their own published rides.';
    LEAVE proc_label;
  END IF;

  -- 7. CHECK SEAT CAPACITY: Prevents overbooking
  IF v_available_seats < p_seats_requested THEN
    ROLLBACK;
    SET p_booking_id = 0;
    SET p_status_code = 'INSUFFICIENT_SEATS';
    SET p_message = CONCAT('Only ', v_available_seats, ' seat(s) available. Requested: ', p_seats_requested);
    LEAVE proc_label;
  END IF;

  -- 8. Calculate total fare on backend
  SET v_total_fare = v_fare_per_seat * p_seats_requested;

  -- 9. Insert Booking record
  INSERT INTO bookings (
    ride_id, passenger_id, seats_booked, pickup_point, dropoff_point, total_fare, status, booking_time
  ) VALUES (
    p_ride_id, p_passenger_id, p_seats_requested, p_pickup, p_dropoff, v_total_fare, 'confirmed', CURRENT_TIMESTAMP
  );

  SET p_booking_id = LAST_INSERT_ID();

  -- 10. Update available seats on ride (guaranteed non-negative by earlier check)
  UPDATE rides
    SET available_seats = available_seats - p_seats_requested
    WHERE ride_id = p_ride_id;

  -- 11. Generate UUID / Reference for ledger transaction
  SET v_txn_id = CONCAT('TXN-', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));

  INSERT INTO transactions (
    transaction_id, booking_id, passenger_id, driver_id, amount, payment_method, payment_status, gateway_reference, transaction_type
  ) VALUES (
    v_txn_id, p_booking_id, p_passenger_id, v_driver_id, v_total_fare, p_payment_method, 'success', CONCAT('PAY_REF_', v_txn_id), 'fare_payment'
  );

  -- 12. Update driver pending settlement
  UPDATE drivers
    SET pending_settlement = pending_settlement + v_total_fare
    WHERE driver_id = v_driver_id;

  -- 13. Create notification for driver and passenger
  INSERT INTO notifications (user_id, title, message, type)
  VALUES 
    (v_driver_id, 'New Seat Booking', CONCAT('Passenger reserved ', p_seats_requested, ' seat(s) on your ride.'), 'seat_request'),
    (p_passenger_id, 'Booking Confirmed', CONCAT('Your booking (ID #', p_booking_id, ') for INR ', v_total_fare, ' is confirmed.'), 'booking_confirmed');

  -- 14. COMMIT TRANSACTION
  COMMIT;

  SET p_status_code = 'SUCCESS';
  SET p_message = 'Booking and payment transaction completed successfully.';
END //


-- ------------------------------------------------------------------------------
-- PROCEDURE 2: SAFE CANCELLATION & SEAT RESTORATION WORKFLOW
-- Restores seats, processes refund record, and audits cancellation.
-- ------------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_safe_cancel_booking //
CREATE PROCEDURE sp_safe_cancel_booking (
  IN p_booking_id INT,
  IN p_requesting_user_id INT,
  IN p_reason VARCHAR(255),
  OUT p_status_code VARCHAR(20),
  OUT p_message VARCHAR(255)
)
proc_label: BEGIN
  DECLARE v_passenger_id INT;
  DECLARE v_ride_id INT;
  DECLARE v_seats_booked INT;
  DECLARE v_total_fare DECIMAL(8, 2);
  DECLARE v_current_status VARCHAR(20);
  DECLARE v_driver_id INT;
  DECLARE v_refund_txn_id VARCHAR(64);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_status_code = 'SQL_ERROR';
    SET p_message = 'Error executing cancellation. Rolled back.';
  END;

  START TRANSACTION;

  -- Lock booking row
  SELECT passenger_id, ride_id, seats_booked, total_fare, status
    INTO v_passenger_id, v_ride_id, v_seats_booked, v_total_fare, v_current_status
    FROM bookings
    WHERE booking_id = p_booking_id
    FOR UPDATE;

  IF v_current_status IS NULL THEN
    ROLLBACK;
    SET p_status_code = 'NOT_FOUND';
    SET p_message = 'Booking record does not exist.';
    LEAVE proc_label;
  END IF;

  -- Verify ownership (unless admin/coordinator)
  IF v_passenger_id <> p_requesting_user_id AND p_requesting_user_id <> 1 THEN
    ROLLBACK;
    SET p_status_code = 'UNAUTHORIZED';
    SET p_message = 'User is not authorized to cancel this booking.';
    LEAVE proc_label;
  END IF;

  IF v_current_status <> 'confirmed' AND v_current_status <> 'pending' THEN
    ROLLBACK;
    SET p_status_code = 'CANNOT_CANCEL';
    SET p_message = CONCAT('Booking in status ', v_current_status, ' cannot be cancelled.');
    LEAVE proc_label;
  END IF;

  -- Lock associated ride row
  SELECT driver_id INTO v_driver_id
    FROM rides
    WHERE ride_id = v_ride_id
    FOR UPDATE;

  -- Update booking status to cancelled
  UPDATE bookings
    SET status = 'cancelled', cancellation_reason = p_reason, cancelled_at = NOW()
    WHERE booking_id = p_booking_id;

  -- Restore available seats on ride
  UPDATE rides
    SET available_seats = available_seats + v_seats_booked
    WHERE ride_id = v_ride_id;

  -- Create refund transaction record
  SET v_refund_txn_id = CONCAT('RFD-', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));

  INSERT INTO transactions (
    transaction_id, booking_id, passenger_id, driver_id, amount, payment_method, payment_status, gateway_reference, transaction_type
  ) VALUES (
    v_refund_txn_id, p_booking_id, v_passenger_id, v_driver_id, v_total_fare, 'simulated_instant', 'refunded', CONCAT('REFUND_FOR_', p_booking_id), 'cancellation_refund'
  );

  -- Adjust driver pending settlement
  UPDATE drivers
    SET pending_settlement = GREATEST(0.00, pending_settlement - v_total_fare)
    WHERE driver_id = v_driver_id;

  -- Send notification
  INSERT INTO notifications (user_id, title, message, type)
  VALUES
    (v_passenger_id, 'Booking Cancelled', CONCAT('Booking #', p_booking_id, ' was cancelled. Refund initiated.'), 'booking_cancelled'),
    (v_driver_id, 'Seat Freed Up', CONCAT(v_seats_booked, ' seat(s) restored on your ride due to cancellation.'), 'ride_update');

  COMMIT;
  SET p_status_code = 'SUCCESS';
  SET p_message = 'Booking cancelled, seats restored, and refund recorded.';
END //

DELIMITER ;

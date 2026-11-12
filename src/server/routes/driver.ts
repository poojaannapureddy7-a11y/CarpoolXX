import { Router, Request, Response } from 'express';
import { db } from '../db.ts';

export const driverRouter = Router();

// Get driver's published rides
driverRouter.get('/rides', (req: Request, res: Response) => {
  const driverId = Number(req.query.driverId) || 4; // Default Rajesh Kumar
  const driverRides = db.rides.filter((r) => r.driver_id === driverId);

  // Attach bookings for each ride
  const enriched = driverRides.map((ride) => {
    const rideBookings = db.bookings.filter((b) => b.ride_id === ride.ride_id);
    return {
      ...ride,
      bookings: rideBookings,
    };
  });

  db.logSql('SELECT * FROM rides WHERE driver_id = ? ORDER BY departure_time DESC;', [driverId], 0.7, 'SUCCESS');

  res.json({
    rides: enriched,
    total: enriched.length,
  });
});

// Get booking requests awaiting driver action
driverRouter.get('/requests', (req: Request, res: Response) => {
  const driverId = Number(req.query.driverId) || 4;
  const driverRideIds = db.rides.filter((r) => r.driver_id === driverId).map((r) => r.ride_id);
  const requests = db.bookings.filter((b) => driverRideIds.includes(b.ride_id));

  res.json({
    requests,
    total: requests.length,
  });
});

// Driver accepts or rejects request
driverRouter.post('/requests/:bookingId/status', async (req: Request, res: Response) => {
  const bookingId = Number(req.params.bookingId);
  const { status, reason } = req.body;

  const booking = db.bookings.find((b) => b.booking_id === bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking request not found.' });
  }

  const ride = db.rides.find((r) => r.ride_id === booking.ride_id);
  if (!ride) {
    return res.status(404).json({ error: 'Associated ride not found.' });
  }

  if (status === 'rejected') {
    booking.status = 'rejected';
    booking.cancellation_reason = reason || 'Declined by driver';
    // Restore seats
    ride.available_seats += booking.seats_booked;
    // Issue refund
    const refundTxnId = `RFD-${Date.now()}`;
    db.transactions.unshift({
      transaction_id: refundTxnId,
      booking_id: booking.booking_id,
      passenger_id: booking.passenger_id,
      passenger_name: booking.passenger_name,
      driver_id: booking.driver_id,
      amount: booking.total_fare,
      payment_method: 'simulated_instant',
      payment_status: 'refunded',
      gateway_reference: `REFUND_DECLINED_${booking.booking_id}`,
      transaction_type: 'cancellation_refund',
      created_at: new Date().toISOString(),
    });

    db.notifications.unshift({
      notification_id: Date.now(),
      user_id: booking.passenger_id,
      title: 'Booking Request Declined',
      message: `Your booking request for ${ride.origin_name} was declined by driver. Immediate refund recorded.`,
      type: 'booking_cancelled',
      is_read: false,
      created_at: new Date().toISOString(),
    });

    db.logSql('UPDATE bookings SET status = ? WHERE booking_id = ?;', ['rejected', bookingId], 0.5, 'SUCCESS');
  } else if (status === 'confirmed') {
    booking.status = 'confirmed';
    db.logSql('UPDATE bookings SET status = ? WHERE booking_id = ?;', ['confirmed', bookingId], 0.5, 'SUCCESS');
  }

  res.json({
    message: `Booking request updated to '${status}'`,
    booking,
  });
});

// Mark ride as completed
driverRouter.post('/rides/:rideId/complete', (req: Request, res: Response) => {
  const rideId = Number(req.params.rideId);
  const ride = db.rides.find((r) => r.ride_id === rideId);
  if (!ride) {
    return res.status(404).json({ error: 'Ride not found' });
  }

  ride.status = 'completed';

  // Mark all bookings as completed and settle earnings
  const rideBookings = db.bookings.filter((b) => b.ride_id === rideId && b.status === 'confirmed');
  rideBookings.forEach((b) => {
    b.status = 'completed';
  });

  const totalFare = rideBookings.reduce((sum, b) => sum + b.total_fare, 0);

  const driverProfile = db.drivers.find((d) => d.driver_id === ride.driver_id);
  if (driverProfile) {
    driverProfile.pending_settlement = Math.max(0, driverProfile.pending_settlement - totalFare);
    driverProfile.total_earnings += totalFare;
  }

  const driverUser = db.users.find((u) => u.user_id === ride.driver_id);
  if (driverUser) {
    driverUser.total_rides_count += 1;
  }

  db.logSql('UPDATE rides SET status = ? WHERE ride_id = ?;', ['completed', rideId], 0.6, 'SUCCESS');

  res.json({
    message: `Ride marked as completed. INR ${totalFare.toFixed(2)} settled to driver earnings.`,
    ride,
  });
});

// Get driver earnings analytics
driverRouter.get('/earnings', (req: Request, res: Response) => {
  const driverId = Number(req.query.driverId) || 4;
  const profile = db.drivers.find((d) => d.driver_id === driverId);
  const driverRides = db.rides.filter((r) => r.driver_id === driverId);

  const rideBreakdown = driverRides.map((r) => {
    const fare = db.bookings
      .filter((b) => b.ride_id === r.ride_id && (b.status === 'confirmed' || b.status === 'completed'))
      .reduce((sum, b) => sum + b.total_fare, 0);
    return {
      ride_id: r.ride_id,
      route: `${r.origin_name} → ${r.destination_name}`,
      date: r.departure_time,
      status: r.status,
      passengersCount: db.bookings.filter((b) => b.ride_id === r.ride_id).length,
      earnings: fare,
    };
  });

  db.logSql('SELECT * FROM view_driver_earnings_summary WHERE driver_id = ?;', [driverId], 0.7, 'SUCCESS');

  res.json({
    settledEarnings: profile?.total_earnings || 0,
    pendingSettlement: profile?.pending_settlement || 0,
    acceptanceRate: profile?.acceptance_rate || 98.5,
    rideBreakdown,
  });
});

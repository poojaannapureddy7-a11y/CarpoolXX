import { Router, Request, Response } from 'express';
import { db } from '../db.ts';

export const bookingsRouter = Router();

// Get bookings for logged-in passenger
bookingsRouter.get('/my-bookings', (req: Request, res: Response) => {
  const passengerId = Number(req.query.passengerId) || 8; // Default demo passenger Karthik Rao
  const userBookings = db.bookings.filter((b) => b.passenger_id === passengerId);

  db.logSql('SELECT * FROM bookings WHERE passenger_id = ? ORDER BY booking_time DESC;', [passengerId], 0.6, 'SUCCESS');

  res.json({
    bookings: userBookings,
    total: userBookings.length,
  });
});

// Cancel a booking (ACID transaction)
bookingsRouter.post('/:id/cancel', async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  const { requestingUserId, reason } = req.body;

  if (!requestingUserId) {
    return res.status(400).json({ error: 'requestingUserId is required.' });
  }

  const result = await db.executeSafeCancellation({
    bookingId,
    requestingUserId: Number(requestingUserId),
    reason: reason || 'Commuter change of schedule',
  });

  if (!result.success) {
    return res.status(400).json({ error: result.message, statusCode: result.statusCode });
  }

  res.json({
    message: result.message,
    refundTransactionId: result.refundTransactionId,
  });
});

// Get passenger transactions
bookingsRouter.get('/transactions', (req: Request, res: Response) => {
  const passengerId = Number(req.query.passengerId) || 8;
  const userTxns = db.transactions.filter((t) => t.passenger_id === passengerId);
  res.json({
    transactions: userTxns,
  });
});

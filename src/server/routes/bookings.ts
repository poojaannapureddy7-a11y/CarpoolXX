import { Router } from 'express';
import type { Request, Response } from 'express';
import { db } from '../db.ts';
import { getRequestUser, isPassenger } from '../auth-utils.ts';

export const bookingsRouter = Router();

// Get bookings for logged-in user (acting as passenger), hydrated with edit history
bookingsRouter.get('/my-bookings', (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to view bookings.' });
  }

  if (!isPassenger(authUser) && authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Only Passenger accounts can view personal ride bookings.' });
  }

  const passengerId =
    authUser.role === 'admin' && req.query.passengerId
      ? Number(req.query.passengerId)
      : authUser.user_id;

  const userBookings = db.bookings
    .filter((b) => b.passenger_id === passengerId)
    .map((b) => ({
      ...b,
      edit_history: db.editHistory.filter((e) => e.booking_id === b.booking_id),
    }));

  db.logSql('SELECT * FROM bookings WHERE passenger_id = ? ORDER BY booking_time DESC;', [passengerId], 0.6, 'SUCCESS');

  res.json({
    bookings: userBookings,
    total: userBookings.length,
  });
});

// Preview pending booking destination edit (recalculates distance & fare delta without mutating state)
bookingsRouter.post('/:id/edit-preview', (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to preview booking edit.' });
  }
  if (!isPassenger(authUser)) {
    return res.status(403).json({ error: 'Only Passenger accounts can edit ride bookings.' });
  }

  const bookingId = Number(req.params.id);
  const { dropoffPoint, dropoffLat, dropoffLng } = req.body;

  const result = db.previewPendingBookingEdit({
    bookingId,
    passengerId: authUser.user_id,
    newDropoffPoint: dropoffPoint || '',
    newDropoffLat: dropoffLat !== undefined ? Number(dropoffLat) : undefined,
    newDropoffLng: dropoffLng !== undefined ? Number(dropoffLng) : undefined,
  });

  if (!result.success) {
    const httpStatus =
      result.statusCode === 'UNAUTHORIZED'
        ? 403
        : result.statusCode === 'NOT_FOUND' || result.statusCode === 'RIDE_MISSING'
        ? 404
        : result.statusCode === 'EDIT_LOCKED'
        ? 409
        : 400;
    return res.status(httpStatus).json({ error: result.message, statusCode: result.statusCode });
  }

  res.json(result);
});

// Edit pending booking destination in place (pickup locked, recalculates fare for post-ride payment)
bookingsRouter.patch('/:id/edit', async (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to edit booking.' });
  }
  if (!isPassenger(authUser)) {
    return res.status(403).json({ error: 'Only Passenger accounts can edit ride bookings.' });
  }

  const bookingId = Number(req.params.id);
  const { dropoffPoint, dropoffLat, dropoffLng } = req.body;

  const result = await db.editPendingBooking({
    bookingId,
    passengerId: authUser.user_id,
    newDropoffPoint: dropoffPoint || '',
    newDropoffLat: dropoffLat !== undefined ? Number(dropoffLat) : undefined,
    newDropoffLng: dropoffLng !== undefined ? Number(dropoffLng) : undefined,
  });

  if (!result.success) {
    const httpStatus =
      result.statusCode === 'UNAUTHORIZED'
        ? 403
        : result.statusCode === 'NOT_FOUND' || result.statusCode === 'RIDE_MISSING'
        ? 404
        : result.statusCode === 'EDIT_LOCKED' || result.statusCode === 'LOCK_CONFLICT'
        ? 409
        : 400;
    return res.status(httpStatus).json({ error: result.message, statusCode: result.statusCode });
  }

  res.json({
    message: result.message,
    booking: result.booking,
    editEntry: result.editEntry,
    transaction: result.transaction,
    walletBalance: result.walletBalance,
  });
});

// Pay for a completed ride booking via CarpoolX Wallet (post-completion settlement)
bookingsRouter.post('/:id/pay', async (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to complete payment.' });
  }
  if (!isPassenger(authUser)) {
    return res.status(403).json({ error: 'Only Passenger accounts can pay for completed ride bookings.' });
  }

  const bookingId = Number(req.params.id);
  const result = await db.executeCompletedRidePayment({
    bookingId,
    passengerId: authUser.user_id,
  });

  if (!result.success) {
    const httpStatus =
      result.statusCode === 'UNAUTHORIZED'
        ? 403
        : result.statusCode === 'NOT_FOUND' || result.statusCode === 'RIDE_MISSING'
        ? 404
        : result.statusCode === 'DUPLICATE_PAYMENT' || result.statusCode === 'PAYMENT_IN_PROGRESS'
        ? 409
        : 400;
    return res.status(httpStatus).json({
      error: result.message,
      statusCode: result.statusCode,
    });
  }

  res.json({
    message: result.message,
    booking: result.booking,
    transaction: result.transaction,
    debitEntry: result.debitEntry,
    creditEntry: result.creditEntry,
    passengerBalanceBefore: result.passengerBalanceBefore,
    passengerBalanceAfter: result.passengerBalanceAfter,
    driverBalanceBefore: result.driverBalanceBefore,
    driverBalanceAfter: result.driverBalanceAfter,
  });
});

// Add Money to CarpoolX Wallet via external funding source (UPI / Card / NetBanking)
bookingsRouter.post('/wallet/topup', (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to add money to wallet.' });
  }
  if (!isPassenger(authUser)) {
    return res.status(403).json({ error: 'Only Passenger accounts maintain a CarpoolX Wallet for ride payments.' });
  }

  const amount = Number(req.body?.amount);
  const source = req.body?.source || req.body?.topupSource || 'upi';
  const result = db.topUpWallet(authUser.user_id, amount, source);
  if (!result.success) {
    return res.status(400).json({ error: result.message });
  }

  res.json({
    message: result.message,
    walletBalance: result.walletBalance,
    ledgerEntry: result.ledgerEntry,
    transaction: result.transaction,
  });
});

// Cancel a booking (ACID transaction — restores seats; refunds only if an overbooking/paid charge existed)
bookingsRouter.post('/:id/cancel', async (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to cancel a booking.' });
  }

  const bookingId = Number(req.params.id);
  const { reason } = req.body;

  const result = await db.executeSafeCancellation({
    bookingId,
    requestingUserId: authUser.user_id,
    reason: reason || 'Commuter change of schedule',
  });

  if (!result.success) {
    const httpStatus =
      result.statusCode === 'UNAUTHORIZED'
        ? 403
        : result.statusCode === 'NOT_FOUND'
        ? 404
        : 400;
    return res.status(httpStatus).json({ error: result.message, statusCode: result.statusCode });
  }

  res.json({
    message: result.message,
    booking: result.booking,
    refundTransactionId: result.refundTransactionId,
  });
});

// Get passenger/user transactions (including top-ups, ride debits, refunds, failed attempts) and wallet ledger
bookingsRouter.get('/transactions', (req: Request, res: Response) => {
  const authUser = getRequestUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'Authentication required to view transactions.' });
  }

  const targetUserId =
    authUser.role === 'admin' && req.query.passengerId
      ? Number(req.query.passengerId)
      : authUser.user_id;

  const targetUser = db.users.find((u) => u.user_id === targetUserId);
  const userTxns = db.transactions.filter(
    (t) => t.passenger_id === targetUserId || t.driver_id === targetUserId
  );
  const walletLedger = db.walletLedger.filter((l) => l.user_id === targetUserId);

  res.json({
    transactions: userTxns,
    walletLedger,
    walletBalance: targetUser?.wallet_balance ?? 0,
    earningsBalance: targetUser?.earnings_balance ?? 0,
  });
});

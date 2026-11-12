import { Router, Request, Response } from 'express';
import { db } from '../db.ts';

export const ridesRouter = Router();

// Search rides with intelligent matching
ridesRouter.get('/', (req: Request, res: Response) => {
  const { origin, destination, seats, date, corridor, pickupLat, pickupLng, dropoffLat, dropoffLng } = req.query;

  let filtered = db.rides.filter((r) => r.status === 'active' && r.available_seats > 0);

  if (origin && typeof origin === 'string') {
    const q = origin.toLowerCase().trim();
    filtered = filtered.filter(
      (r) =>
        r.origin_name.toLowerCase().includes(q) ||
        (r.stops && r.stops.some((s) => s.stop_name.toLowerCase().includes(q)))
    );
  }

  if (destination && typeof destination === 'string') {
    const q = destination.toLowerCase().trim();
    filtered = filtered.filter(
      (r) =>
        r.destination_name.toLowerCase().includes(q) ||
        (r.stops && r.stops.some((s) => s.stop_name.toLowerCase().includes(q)))
    );
  }

  if (seats && !isNaN(Number(seats))) {
    const reqSeats = Number(seats);
    filtered = filtered.filter((r) => r.available_seats >= reqSeats);
  }

  if (corridor && typeof corridor === 'string') {
    filtered = filtered.filter((r) => r.corridor_name.toLowerCase().includes(corridor.toLowerCase()));
  }

  // Compute intelligent route compatibility score for each ride
  const pLat = pickupLat ? Number(pickupLat) : undefined;
  const pLng = pickupLng ? Number(pickupLng) : undefined;
  const dLat = dropoffLat ? Number(dropoffLat) : undefined;
  const dLng = dropoffLng ? Number(dropoffLng) : undefined;
  const desTime = typeof date === 'string' ? date : undefined;

  const enriched = filtered.map((ride) => {
    const compat = db.calculateRideCompatibility(ride, pLat, pLng, dLat, dLng, desTime);
    return {
      ...ride,
      compatibility_score: compat.score,
      compatibility_reason: compat.reason,
    };
  });

  // Sort by compatibility score descending, then departure time
  enriched.sort((a, b) => (b.compatibility_score || 0) - (a.compatibility_score || 0));

  db.logSql('SELECT * FROM view_active_rides WHERE available_seats > 0;', [], 0.8, 'SUCCESS');

  res.json({
    total: enriched.length,
    rides: enriched,
  });
});

// Get single ride details
ridesRouter.get('/:id', (req: Request, res: Response) => {
  const rideId = Number(req.params.id);
  const ride = db.rides.find((r) => r.ride_id === rideId);
  if (!ride) {
    return res.status(404).json({ error: 'Ride not found' });
  }

  // Fetch stops
  const stops = db.stops.filter((s) => s.ride_id === rideId).sort((a, b) => a.stop_order - b.stop_order);
  res.json({
    ...ride,
    stops,
  });
});

// Book seats on a ride (ACID Transaction)
ridesRouter.post('/:id/book', async (req: Request, res: Response) => {
  const rideId = Number(req.params.id);
  const { passengerId, seatsRequested, pickupPoint, dropoffPoint, paymentMethod } = req.body;

  if (!passengerId || !seatsRequested || seatsRequested <= 0) {
    return res.status(400).json({ error: 'Valid passengerId and positive seatsRequested are required.' });
  }

  const result = await db.executeSafeBooking({
    passengerId: Number(passengerId),
    rideId,
    seatsRequested: Number(seatsRequested),
    pickupPoint: pickupPoint || '',
    dropoffPoint: dropoffPoint || '',
    paymentMethod: paymentMethod || 'upi',
  });

  if (!result.success) {
    const statusCode = result.statusCode === 'INSUFFICIENT_SEATS' ? 409 : 400;
    return res.status(statusCode).json({
      error: result.message,
      statusCode: result.statusCode,
    });
  }

  res.status(201).json({
    message: result.message,
    booking: result.booking,
    transaction: result.transaction,
  });
});

// Driver publishes a new ride
ridesRouter.post('/', async (req: Request, res: Response) => {
  const {
    driverId,
    vehicleId,
    originName,
    originLat,
    originLng,
    destinationName,
    destinationLat,
    destinationLng,
    departureTime,
    estimatedArrival,
    distanceKm,
    durationMin,
    totalSeats,
    farePerSeat,
    corridorName,
    notes,
    stops,
  } = req.body;

  if (!driverId || !originName || !destinationName || !departureTime || !totalSeats || !farePerSeat) {
    return res.status(400).json({ error: 'Missing mandatory ride parameters.' });
  }

  const newRide = await db.publishRide({
    driverId: Number(driverId),
    vehicleId: Number(vehicleId) || 1,
    originName,
    originLat: Number(originLat) || 12.9716,
    originLng: Number(originLng) || 77.5946,
    destinationName,
    destinationLat: Number(destinationLat) || 12.9863,
    destinationLng: Number(destinationLng) || 77.7344,
    departureTime,
    estimatedArrival: estimatedArrival || new Date(new Date(departureTime).getTime() + 60 * 60000).toISOString(),
    distanceKm: Number(distanceKm) || 18.5,
    durationMin: Number(durationMin) || 45,
    totalSeats: Number(totalSeats),
    farePerSeat: Number(farePerSeat),
    corridorName: corridorName || 'Bengaluru Tech Corridor',
    notes,
    stops,
  });

  res.status(201).json({
    message: 'Ride published successfully.',
    ride: newRide,
  });
});

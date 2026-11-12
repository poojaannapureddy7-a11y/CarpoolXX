import { Router, Request, Response } from 'express';
import { db } from '../db.ts';

export const coordinatorRouter = Router();

// Operational metrics for Carpool Coordinator
coordinatorRouter.get('/overview', (req: Request, res: Response) => {
  const pendingRequests = db.bookings.filter((b) => b.status === 'pending').length;
  const activeGroups = db.groups.filter((g) => g.status === 'active').length;
  const confirmedBookings = db.bookings.filter((b) => b.status === 'confirmed').length;
  const openIssues = db.issues.filter((i) => i.status === 'open' || i.status === 'investigating').length;

  res.json({
    pendingRequests,
    activeGroups,
    confirmedBookings,
    openIssues,
    totalRidesMonitored: db.rides.length,
  });
});

// Unassigned passenger requests for corridor matching
coordinatorRouter.get('/requests', (req: Request, res: Response) => {
  // Pending bookings or general requests along Bengaluru tech corridors
  const requests = [
    {
      request_id: 'REQ-BLR-01',
      passenger_name: 'Pooja Reddy',
      passenger_email: 'pooja.r@biotech.in',
      phone: '+91 97410 77123',
      pickup_location: 'Indiranagar Metro Station',
      pickup_lat: 12.978369,
      pickup_lng: 77.640836,
      destination_location: 'Electronic City Phase 1',
      destination_lat: 12.839939,
      destination_lng: 77.677003,
      travel_date: '2026-11-12T09:30:00Z',
      seats_requested: 1,
      status: 'matching_in_progress',
      preferred_corridor: 'Hosur Road Elevated Corridor',
    },
    {
      request_id: 'REQ-BLR-02',
      passenger_name: 'Manish Verma',
      passenger_email: 'm.verma@fintech.io',
      phone: '+91 97410 88234',
      pickup_location: 'Koramangala Sony World',
      pickup_lat: 12.935193,
      pickup_lng: 77.624481,
      destination_location: 'Whitefield ITPL',
      destination_lat: 12.986345,
      destination_lng: 77.734458,
      travel_date: '2026-11-12T11:00:00Z',
      seats_requested: 2,
      status: 'pending_coordinator_pairing',
      preferred_corridor: 'Outer Ring Road (ORR) Spine',
    },
    {
      request_id: 'REQ-BLR-03',
      passenger_name: 'Divya Nambiar',
      passenger_email: 'divya.n@aerospace.org',
      phone: '+91 97410 99345',
      pickup_location: 'Hebbal Flyover',
      pickup_lat: 13.035847,
      pickup_lng: 77.597022,
      destination_location: 'Indiranagar 100ft Road',
      destination_lat: 12.978369,
      destination_lng: 77.640836,
      travel_date: '2026-11-12T14:00:00Z',
      seats_requested: 1,
      status: 'matching_in_progress',
      preferred_corridor: 'North-Central Link',
    },
  ];

  res.json({ requests });
});

// Coordinator intelligent match recommendation
coordinatorRouter.post('/match', (req: Request, res: Response) => {
  const { pickupLat, pickupLng, dropoffLat, dropoffLng, departureTime, seatsRequested } = req.body;

  const matches = db.rides
    .filter((r) => r.status === 'active' && r.available_seats >= (seatsRequested || 1))
    .map((ride) => {
      const compat = db.calculateRideCompatibility(
        ride,
        pickupLat ? Number(pickupLat) : undefined,
        pickupLng ? Number(pickupLng) : undefined,
        dropoffLat ? Number(dropoffLat) : undefined,
        dropoffLng ? Number(dropoffLng) : undefined,
        departureTime
      );
      return {
        ride,
        compatibilityScore: compat.score,
        compatibilityReason: compat.reason,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

  db.logSql('SELECT * FROM view_active_rides WHERE available_seats >= ? ORDER BY departure_time;', [seatsRequested || 1], 0.7, 'SUCCESS');

  res.json({ matches });
});

// Active Carpool Groups
coordinatorRouter.get('/groups', (req: Request, res: Response) => {
  res.json({ groups: db.groups });
});

// Issue Reports
coordinatorRouter.get('/issues', (req: Request, res: Response) => {
  res.json({ issues: db.issues });
});

// Resolve issue ticket
coordinatorRouter.post('/issues/:id/resolve', (req: Request, res: Response) => {
  const issueId = Number(req.params.id);
  const { resolutionNotes } = req.body;

  const issue = db.issues.find((i) => i.issue_id === issueId);
  if (!issue) {
    return res.status(404).json({ error: 'Issue ticket not found.' });
  }

  issue.status = 'resolved';
  issue.resolution_notes = resolutionNotes || 'Resolved through operational coordinator intervention.';

  db.logSql('UPDATE issue_reports SET status = ?, resolution_notes = ? WHERE issue_id = ?;', ['resolved', issue.resolution_notes, issueId], 0.6, 'SUCCESS');

  res.json({
    message: 'Issue report resolved successfully.',
    issue,
  });
});

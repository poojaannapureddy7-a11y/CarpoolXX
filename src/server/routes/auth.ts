import { Router, Request, Response } from 'express';
import { db } from '../db.ts';
import { UserRole } from '../../types';

export const authRouter = Router();

// Register new user (passenger or driver)
authRouter.post('/register', async (req: Request, res: Response) => {
  const { fullName, email, phone, password, role, licenseNumber, vehicleModel, registrationNumber } = req.body;

  if (!fullName || !email || !phone || !password || !role) {
    return res.status(400).json({ error: 'Please provide all required registration fields.' });
  }

  const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered in the CarpoolX network.' });
  }

  const newUserId = db.users.length > 0 ? Math.max(...db.users.map((u) => u.user_id)) + 1 : 1;
  const newUser = {
    user_id: newUserId,
    full_name: fullName,
    email: email.toLowerCase(),
    phone,
    password_hash: '$2b$10$simulated_bcrypt_hash_carpoolx',
    role: role as UserRole,
    avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`,
    is_active: true,
    rating: 5.0,
    total_rides_count: 0,
    created_at: new Date().toISOString(),
  };

  db.users.push(newUser);

  if (role === 'passenger') {
    db.passengers.push({
      passenger_id: newUserId,
      emergency_contact: phone,
      preferred_payment_mode: 'upi',
      total_spent: 0,
      carbon_saved_kg: 0,
    });
  } else if (role === 'driver') {
    db.drivers.push({
      driver_id: newUserId,
      license_number: licenseNumber || `KA-01-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      license_expiry: '2032-12-31',
      is_verified: true,
      total_earnings: 0,
      pending_settlement: 0,
      acceptance_rate: 100.0,
    });

    if (vehicleModel) {
      db.vehicles.push({
        vehicle_id: db.vehicles.length + 1,
        driver_id: newUserId,
        make_model: vehicleModel,
        registration_number: registrationNumber || `KA-01-EV-${Math.floor(1000 + Math.random() * 9000)}`,
        vehicle_type: 'ev_crossover',
        fuel_type: 'electric',
        color: 'Titanium Grey',
        total_capacity: 4,
        is_active: true,
      });
    }
  }

  db.logSql('INSERT INTO users (full_name, email, phone, role) VALUES (?, ?, ?, ?);', [fullName, email, phone, role], 0.8, 'SUCCESS');

  res.status(201).json({
    message: 'User registered successfully',
    user: newUser,
    token: `carpoolx_token_${newUserId}_${Date.now()}`,
  });
});

// Login
authRouter.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter both email and password.' });
  }

  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password credentials.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'Your CarpoolX account has been deactivated by the administrator.' });
  }

  db.logSql('SELECT * FROM users WHERE email = ? LIMIT 1;', [email], 0.5, 'SUCCESS');

  res.json({
    message: 'Authentication successful',
    user,
    token: `carpoolx_token_${user.user_id}_${Date.now()}`,
  });
});

// Demo switch role helper for presentation convenience
authRouter.post('/switch-role', (req: Request, res: Response) => {
  const { role } = req.body;
  const user = db.users.find((u) => u.role === role);
  if (!user) {
    return res.status(404).json({ error: `No demo account found for role ${role}` });
  }
  res.json({
    user,
    token: `carpoolx_token_${user.user_id}_${Date.now()}`,
  });
});

// Current user profile
authRouter.get('/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  let userId = 8; // Default passenger (Karthik Rao)
  if (authHeader && authHeader.includes('carpoolx_token_')) {
    const parts = authHeader.split('_');
    if (parts.length >= 3 && !isNaN(Number(parts[2]))) {
      userId = Number(parts[2]);
    }
  }
  const user = db.users.find((u) => u.user_id === userId) || db.users[0];
  res.json({ user });
});

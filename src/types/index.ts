export type UserRole = 'passenger' | 'driver' | 'admin' | 'coordinator';

export interface User {
  user_id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar_url?: string;
  is_active: boolean;
  rating: number;
  total_rides_count: number;
  created_at: string;
}

export interface PassengerProfile {
  passenger_id: number;
  emergency_contact: string;
  preferred_payment_mode: 'upi' | 'card' | 'wallet' | 'cash';
  corporate_domain?: string;
  total_spent: number;
  carbon_saved_kg: number;
}

export interface DriverProfile {
  driver_id: number;
  license_number: string;
  license_expiry: string;
  is_verified: boolean;
  total_earnings: number;
  pending_settlement: number;
  acceptance_rate: number;
}

export interface Vehicle {
  vehicle_id: number;
  driver_id: number;
  make_model: string;
  registration_number: string;
  vehicle_type: 'sedan' | 'suv' | 'hatchback' | 'ev_crossover';
  fuel_type: 'electric' | 'petrol' | 'diesel' | 'cng';
  color: string;
  total_capacity: number;
  is_active: boolean;
}

export interface RideStop {
  stop_id: number;
  ride_id: number;
  stop_name: string;
  stop_order: number;
  stop_lat: number;
  stop_lng: number;
  estimated_stop_time: string;
  fare_from_origin: number;
}

export interface Ride {
  ride_id: number;
  driver_id: number;
  driver_name: string;
  driver_phone: string;
  driver_rating: number;
  vehicle_id: number;
  vehicle_model: string;
  registration_number: string;
  vehicle_type: string;
  fuel_type: string;
  origin_name: string;
  origin_lat: number;
  origin_lng: number;
  destination_name: string;
  destination_lat: number;
  destination_lng: number;
  departure_time: string;
  estimated_arrival: string;
  estimated_distance_km: number;
  estimated_duration_min: number;
  total_seats: number;
  available_seats: number;
  fare_per_seat: number;
  status: 'active' | 'completed' | 'cancelled' | 'in_transit';
  corridor_name: string;
  notes?: string;
  stops?: RideStop[];
  compatibility_score?: number;
  compatibility_reason?: string;
}

export interface Booking {
  booking_id: number;
  ride_id: number;
  passenger_id: number;
  passenger_name: string;
  passenger_email: string;
  passenger_phone: string;
  driver_id: number;
  driver_name: string;
  driver_phone: string;
  vehicle_model: string;
  registration_number: string;
  origin_name: string;
  destination_name: string;
  departure_time: string;
  seats_booked: number;
  pickup_point: string;
  dropoff_point: string;
  total_fare: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';
  booking_time: string;
  cancellation_reason?: string;
  transaction_id?: string;
  payment_method?: string;
  payment_status?: string;
}

export interface Transaction {
  transaction_id: string;
  booking_id: number;
  passenger_id: number;
  passenger_name?: string;
  driver_id: number;
  driver_name?: string;
  amount: number;
  payment_method: 'upi' | 'card' | 'wallet' | 'cash' | 'simulated_instant';
  payment_status: 'success' | 'pending' | 'refunded' | 'failed';
  gateway_reference: string;
  transaction_type: 'fare_payment' | 'cancellation_refund' | 'driver_payout';
  created_at: string;
}

export interface CarpoolGroup {
  group_id: number;
  group_name: string;
  corridor_name: string;
  coordinator_id?: number;
  coordinator_name?: string;
  ride_id: number;
  driver_name: string;
  vehicle_model: string;
  status: 'forming' | 'active' | 'completed' | 'disbanded';
  members: {
    member_id: number;
    passenger_id: number;
    passenger_name: string;
    seats: number;
    joined_at: string;
  }[];
}

export interface IssueReport {
  issue_id: number;
  reporter_id: number;
  reporter_name: string;
  ride_id?: number;
  booking_id?: number;
  category: 'driver_delay' | 'passenger_no_show' | 'route_deviation' | 'overbooking_conflict' | 'vehicle_condition' | 'billing_issue';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  description: string;
  assigned_coordinator_id?: number;
  assigned_coordinator_name?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface Notification {
  notification_id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'booking_confirmed' | 'booking_cancelled' | 'seat_request' | 'ride_update' | 'payment_success' | 'system_alert';
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  log_id: number;
  user_id?: number;
  user_name?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  ip_address: string;
  details?: Record<string, unknown>;
  created_at: string;
}

export interface TestCaseResult {
  testId: string;
  description: string;
  input: string;
  expected: string;
  actual: string;
  status: 'PASS' | 'FAIL';
  executionTimeMs: number;
}

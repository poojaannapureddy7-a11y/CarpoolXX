import {
  User,
  Ride,
  Booking,
  Transaction,
  CarpoolGroup,
  IssueReport,
  Notification,
  AuditLog,
  TestCaseResult,
} from '../types';

const BASE_URL = '/api';

let currentAuthToken: string | null = 'carpoolx_token_8_demo';

export const setApiAuthToken = (token: string | null) => {
  currentAuthToken = token;
};

const getAuthHeaders = (): Record<string, string> => {
  return currentAuthToken ? { Authorization: `Bearer ${currentAuthToken}` } : {};
};

export const api = {
  // Health & DB status
  getHealth: async () => {
    const res = await fetch(`${BASE_URL}/health`);
    return res.json();
  },

  getDbStatus: async () => {
    const res = await fetch(`${BASE_URL}/admin/db-status`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to fetch database status');
    }
    return res.json();
  },

  // Auth
  register: async (data: any) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Registration failed');
    }
    return res.json();
  },

  login: async (email: string, password: string) => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Login failed');
    }
    return res.json();
  },

  switchRole: async (role: string) => {
    const res = await fetch(`${BASE_URL}/auth/switch-role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    return res.json();
  },

  getMe: async () => {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  // Rides
  getRides: async (params?: {
    origin?: string;
    destination?: string;
    seats?: number;
    corridor?: string;
    date?: string;
    pickupLat?: number;
    pickupLng?: number;
    dropoffLat?: number;
    dropoffLng?: number;
  }): Promise<{ rides: Ride[]; total: number; matchType?: string; matchBanner?: string | null }> => {
    const query = new URLSearchParams();
    if (params?.origin) query.set('origin', params.origin);
    if (params?.destination) query.set('destination', params.destination);
    if (params?.seats) query.set('seats', String(params.seats));
    if (params?.corridor) query.set('corridor', params.corridor);
    if (params?.date) query.set('date', params.date);
    if (params?.pickupLat) query.set('pickupLat', String(params.pickupLat));
    if (params?.pickupLng) query.set('pickupLng', String(params.pickupLng));
    if (params?.dropoffLat) query.set('dropoffLat', String(params.dropoffLat));
    if (params?.dropoffLng) query.set('dropoffLng', String(params.dropoffLng));

    const res = await fetch(`${BASE_URL}/rides?${query.toString()}`);
    return res.json();
  },

  getRideById: async (id: number): Promise<Ride> => {
    const res = await fetch(`${BASE_URL}/rides/${id}`);
    if (!res.ok) throw new Error('Ride not found');
    return res.json();
  },

  publishRide: async (data: any) => {
    const res = await fetch(`${BASE_URL}/rides`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to publish ride');
    }
    return res.json();
  },

  bookRide: async (rideId: number, data: {
    passengerId: number;
    seatsRequested: number;
    pickupPoint: string;
    dropoffPoint: string;
    paymentMethod: string;
  }) => {
    const res = await fetch(`${BASE_URL}/rides/${rideId}/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Booking failed');
    }
    return json;
  },

  // Bookings & Cancellations
  getPassengerBookings: async (passengerId: number): Promise<{ bookings: Booking[]; total: number }> => {
    const res = await fetch(`${BASE_URL}/bookings/my-bookings?passengerId=${passengerId}`);
    return res.json();
  },

  cancelBooking: async (bookingId: number, data: { requestingUserId: number; reason: string }) => {
    const res = await fetch(`${BASE_URL}/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Cancellation failed');
    }
    return json;
  },

  getPassengerTransactions: async (passengerId: number): Promise<{ transactions: Transaction[] }> => {
    const res = await fetch(`${BASE_URL}/bookings/transactions?passengerId=${passengerId}`);
    return res.json();
  },

  // Driver
  getDriverRides: async (driverId: number) => {
    const res = await fetch(`${BASE_URL}/driver/rides?driverId=${driverId}`);
    return res.json();
  },

  getDriverRequests: async (driverId: number) => {
    const res = await fetch(`${BASE_URL}/driver/requests?driverId=${driverId}`);
    return res.json();
  },

  updateRequestStatus: async (bookingId: number, status: 'confirmed' | 'rejected', reason?: string) => {
    const res = await fetch(`${BASE_URL}/driver/requests/${bookingId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reason }),
    });
    return res.json();
  },

  completeRide: async (rideId: number) => {
    const res = await fetch(`${BASE_URL}/driver/rides/${rideId}/complete`, {
      method: 'POST',
    });
    return res.json();
  },

  getDriverEarnings: async (driverId: number) => {
    const res = await fetch(`${BASE_URL}/driver/earnings?driverId=${driverId}`);
    return res.json();
  },

  // Coordinator
  getCoordinatorOverview: async () => {
    const res = await fetch(`${BASE_URL}/coordinator/overview`);
    return res.json();
  },

  getCoordinatorRequests: async () => {
    const res = await fetch(`${BASE_URL}/coordinator/requests`);
    return res.json();
  },

  getCoordinatorMatches: async (data: any) => {
    const res = await fetch(`${BASE_URL}/coordinator/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  getCoordinatorGroups: async (): Promise<{ groups: CarpoolGroup[] }> => {
    const res = await fetch(`${BASE_URL}/coordinator/groups`);
    return res.json();
  },

  getCoordinatorIssues: async (): Promise<{ issues: IssueReport[] }> => {
    const res = await fetch(`${BASE_URL}/coordinator/issues`);
    return res.json();
  },

  resolveIssue: async (issueId: number, resolutionNotes: string) => {
    const res = await fetch(`${BASE_URL}/coordinator/issues/${issueId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNotes }),
    });
    return res.json();
  },

  // Admin
  getAdminStats: async () => {
    const res = await fetch(`${BASE_URL}/admin/stats`);
    return res.json();
  },

  getAdminUsers: async (role?: string, query?: string): Promise<{ users: User[]; total: number }> => {
    const q = new URLSearchParams();
    if (role) q.set('role', role);
    if (query) q.set('query', query);
    const res = await fetch(`${BASE_URL}/admin/users?${q.toString()}`);
    return res.json();
  },

  toggleUserStatus: async (userId: number, isActive: boolean) => {
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    });
    return res.json();
  },

  getAdminAuditLogs: async (): Promise<{ logs: AuditLog[] }> => {
    const res = await fetch(`${BASE_URL}/admin/audit-logs`);
    return res.json();
  },

  getAdminReport: async (type: string) => {
    const res = await fetch(`${BASE_URL}/admin/reports/${type}`);
    return res.json();
  },

  executeSql: async (sql: string) => {
    const res = await fetch(`${BASE_URL}/admin/execute-sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ sql }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'SQL execution failed');
    }
    return json;
  },

  runTestSuite: async (): Promise<{ totalTests: number; passCount: number; failCount: number; results: TestCaseResult[] }> => {
    const res = await fetch(`${BASE_URL}/admin/run-test-suite`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Test suite execution failed');
    }
    return json;
  },

  // Traffic
  getBengaluruCorridors: async () => {
    const res = await fetch(`${BASE_URL}/traffic/bengaluru-corridors`);
    return res.json();
  },
};

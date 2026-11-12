import React, { useState, useEffect } from 'react';
import {
  Car,
  Plus,
  CheckCircle,
  XCircle,
  DollarSign,
  TrendingUp,
  Clock,
  ShieldCheck,
  Users,
  Navigation,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';
import { Ride, Booking } from '../../types';
import { PublishRideModal } from '../../components/rides/PublishRideModal.tsx';
import cockpitHudImage from '../../assets/images/driver_cockpit_hud_1794490424108.jpg';

export const DriverDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'rides' | 'requests' | 'earnings'>('overview');
  const [rides, setRides] = useState<Ride[]>([]);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const driverId = user?.user_id || 4; // Default Rajesh Kumar

  const loadData = async () => {
    try {
      const [ridesRes, reqRes, earnRes] = await Promise.all([
        api.getDriverRides(driverId),
        api.getDriverRequests(driverId),
        api.getDriverEarnings(driverId),
      ]);
      setRides(ridesRes.rides || []);
      setRequests(reqRes.requests || []);
      setEarnings(earnRes);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [driverId]);

  const handleRequestStatus = async (bookingId: number, status: 'confirmed' | 'rejected') => {
    try {
      await api.updateRequestStatus(bookingId, status);
      setActionMessage(`Booking #${bookingId} marked as ${status}.`);
      loadData();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const handleCompleteRide = async (rideId: number) => {
    try {
      const res = await api.completeRide(rideId);
      setActionMessage(res.message);
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to complete ride');
    }
  };

  // KPIs
  const totalRides = rides.length;
  const activeRides = rides.filter((r) => r.status === 'active').length;
  const completedRides = rides.filter((r) => r.status === 'completed').length;
  const pendingRequests = requests.filter((r) => r.status === 'pending').length;
  const totalSeatsSold = requests.filter((r) => r.status === 'confirmed' || r.status === 'completed').reduce((sum, r) => sum + r.seats_booked, 0);

  return (
    <div className="space-y-8">
      {/* Driver Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
            Driver & Fleet Partner Console
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Welcome, {user?.full_name || 'Rajesh Kumar'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Tata Nexon EV Max (KA-01-MJ-4821) · Verified Driving License · Driver Rating: 4.92 ★
          </p>
        </div>

        <button
          onClick={() => setIsPublishModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Publish New Ride</span>
        </button>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 shrink-0 text-cyan-400" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 text-xs">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'overview'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('rides')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'rides'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          My Rides ({rides.length})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'requests'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Passenger Requests ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('earnings')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'earnings'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Earnings & Settlements
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Total Rides</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{totalRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Active Corridors</span>
              <p className="text-2xl font-bold font-mono text-cyan-300 mt-1 tabular-nums">{activeRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Completed</span>
              <p className="text-2xl font-bold font-mono text-emerald-400 mt-1 tabular-nums">{completedRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Seats Sold</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{totalSeatsSold}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Pending Settlement</span>
              <p className="text-2xl font-bold font-mono text-amber-300 mt-1 tabular-nums">
                ₹{earnings?.pendingSettlement?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800 col-span-2 lg:col-span-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Settled Earnings</span>
              <p className="text-2xl font-bold font-mono text-cyan-400 mt-1 tabular-nums">
                ₹{earnings?.settledEarnings?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>

          {/* Cockpit HUD Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl bg-[#0D1628] border border-slate-800 p-6">
            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-700/80">
              <img
                src={cockpitHudImage}
                alt="Electric Car Cockpit Navigation HUD in Bengaluru"
                className="w-full h-48 object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold font-mono">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>BENGALURU CORRIDOR PARTNER VEHICLE</span>
              </div>
              <h3 className="text-lg font-bold text-white">Tata Nexon EV Max · KA-01-MJ-4821</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your vehicle is configured with 4 total seats. The DBMS transactional engine locks available seats in real-time, eliminating physical overbooking on Hosur Road and ORR corridors.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-[#111D35] text-cyan-300 border border-slate-700">
                  Acceptance Rate: {earnings?.acceptanceRate || 98.5}%
                </span>
                <span className="px-2.5 py-1 rounded bg-[#111D35] text-emerald-400 border border-slate-700">
                  100% Zero-Dispute Record
                </span>
              </div>
            </div>
          </div>

          {/* Active Rides Quick List */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Your Published Rides</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rides.map((r) => (
                <div key={r.ride_id} className="p-5 rounded-2xl bg-[#0D1628] border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-cyan-300 font-semibold">RIDE #{r.ride_id}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                        r.status === 'active'
                          ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white">{r.origin_name} → {r.destination_name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">Corridor: {r.corridor_name}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-[#111D35] p-2.5 rounded-xl border border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Available</span>
                      <span className="font-bold text-white">{r.available_seats} / {r.total_seats}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Seat Fare</span>
                      <span className="font-bold text-cyan-300">₹{r.fare_per_seat}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Dep. Time</span>
                      <span className="font-bold text-white">{new Date(r.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>

                  {r.status === 'active' && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => handleCompleteRide(r.ride_id)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Mark Ride as Completed
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY RIDES TABLE */}
      {activeTab === 'rides' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Ride ID</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Departure</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Fare</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300 font-mono">
                {rides.map((r) => (
                  <tr key={r.ride_id} className="hover:bg-[#162544]/60 transition-colors">
                    <td className="px-4 py-3 font-bold text-cyan-300">#{r.ride_id}</td>
                    <td className="px-4 py-3 font-sans">
                      <p className="font-semibold text-white">{r.origin_name} → {r.destination_name}</p>
                      <p className="text-[11px] text-slate-400">{r.corridor_name}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {new Date(r.departure_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3">{r.available_seats} / {r.total_seats}</td>
                    <td className="px-4 py-3 font-bold text-white">₹{r.fare_per_seat.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          r.status === 'active'
                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status === 'active' && (
                        <button
                          onClick={() => handleCompleteRide(r.ride_id)}
                          className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30 cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: REQUESTS TABLE */}
      {activeTab === 'requests' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Passenger</th>
                  <th className="px-4 py-3">Pickup / Dropoff</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Fare</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {requests.map((req) => (
                  <tr key={req.booking_id} className="hover:bg-[#162544]/60 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-cyan-300">#{req.booking_id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{req.passenger_name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{req.passenger_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <p>{req.pickup_point}</p>
                      <p className="text-[11px] text-slate-500">to {req.dropoff_point}</p>
                    </td>
                    <td className="px-4 py-3 font-mono">{req.seats_booked}</td>
                    <td className="px-4 py-3 font-mono font-bold text-white">₹{req.total_fare.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                          req.status === 'confirmed'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : req.status === 'rejected'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {req.status === 'confirmed' && (
                        <button
                          onClick={() => handleRequestStatus(req.booking_id, 'rejected')}
                          className="text-rose-400 hover:text-rose-300 text-xs font-semibold cursor-pointer"
                        >
                          Decline & Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: EARNINGS TABLE */}
      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-[#0D1628] border border-slate-800 space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Settled Lifetime Earnings
              </span>
              <p className="text-3xl font-extrabold font-mono text-cyan-400">
                ₹{earnings?.settledEarnings?.toFixed(2) || '0.00'}
              </p>
              <p className="text-xs text-slate-400">Transferred directly to your registered bank account / UPI VPA.</p>
            </div>
            <div className="p-6 rounded-2xl bg-[#0D1628] border border-slate-800 space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Pending Trips Settlement
              </span>
              <p className="text-3xl font-extrabold font-mono text-amber-300">
                ₹{earnings?.pendingSettlement?.toFixed(2) || '0.00'}
              </p>
              <p className="text-xs text-slate-400">Held in platform escrow; automatically released upon ride completion.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
            <div className="p-4 border-b border-slate-800 font-bold text-xs text-white">
              Ride-Wise Settlement Breakdown
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Ride ID</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Passengers</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Gross Fare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-slate-300">
                  {earnings?.rideBreakdown?.map((rb: any) => (
                    <tr key={rb.ride_id} className="hover:bg-[#162544]/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-cyan-300">#{rb.ride_id}</td>
                      <td className="px-4 py-3 font-sans text-white">{rb.route}</td>
                      <td className="px-4 py-3">{rb.passengersCount} Commuter(s)</td>
                      <td className="px-4 py-3 capitalize">{rb.status}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-400">₹{rb.earnings.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {isPublishModalOpen && (
        <PublishRideModal
          onClose={() => setIsPublishModalOpen(false)}
          onSuccess={() => {
            loadData();
            setActionMessage('New carpool published successfully to the Bengaluru network!');
            setTimeout(() => setActionMessage(null), 4000);
          }}
        />
      )}
    </div>
  );
};

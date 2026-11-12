import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  ShieldCheck,
  Leaf,
  DollarSign,
  AlertCircle,
  XCircle,
  ChevronRight,
  Search,
  ArrowRight,
  Car,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';
import { Booking, Transaction } from '../../types';

interface PassengerDashboardProps {
  onFindRide: () => void;
}

export const PassengerDashboard: React.FC<PassengerDashboardProps> = ({ onFindRide }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'payments' | 'history'>('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelModalBooking, setCancelModalBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('Change in morning office schedule');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const passengerId = user?.user_id || 8;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [bookingsData, txnsData] = await Promise.all([
        api.getPassengerBookings(passengerId),
        api.getPassengerTransactions(passengerId),
      ]);
      setBookings(bookingsData.bookings || []);
      setTransactions(txnsData.transactions || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [passengerId]);

  const handleCancelBooking = async () => {
    if (!cancelModalBooking) return;
    setIsCancelling(true);
    setCancelError(null);
    try {
      await api.cancelBooking(cancelModalBooking.booking_id, {
        requestingUserId: passengerId,
        reason: cancelReason,
      });
      setCancelModalBooking(null);
      loadData();
    } catch (err: any) {
      setCancelError(err.message || 'Failed to cancel booking.');
    } finally {
      setIsCancelling(false);
    }
  };

  // Metrics
  const totalBooked = bookings.length;
  const upcomingRides = bookings.filter((b) => b.status === 'confirmed').length;
  const completedRides = bookings.filter((b) => b.status === 'completed').length;
  const cancelledRides = bookings.filter((b) => b.status === 'cancelled').length;
  const totalSpent = transactions
    .filter((t) => t.payment_status === 'success')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-8">
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
            Passenger Mobility Dashboard
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Welcome back, {user?.full_name || 'Karthik Rao'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Infosys Bengaluru Tech Corridor · Corporate Commuter Tier: Platinum Green
          </p>
        </div>

        <button
          onClick={onFindRide}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer flex items-center gap-2 self-start sm:self-auto"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Find a Ride</span>
        </button>
      </div>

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
          onClick={() => setActiveTab('bookings')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'bookings'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          My Bookings ({upcomingRides})
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'payments'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Payments & Transactions
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* KPI Cards Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Total Rides Booked</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{totalBooked}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Upcoming Rides</span>
              <p className="text-2xl font-bold font-mono text-cyan-300 mt-1 tabular-nums">{upcomingRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Completed Trips</span>
              <p className="text-2xl font-bold font-mono text-emerald-400 mt-1 tabular-nums">{completedRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Cancelled</span>
              <p className="text-2xl font-bold font-mono text-slate-400 mt-1 tabular-nums">{cancelledRides}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800 col-span-2 lg:col-span-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Total Spent</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">₹{totalSpent.toFixed(2)}</p>
            </div>
          </div>

          {/* Environmental Carbon Impact Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-[#0D1628] to-[#111D35] border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Your Green Commute Contribution</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  By carpooling instead of driving solo, you have prevented <strong>142.5 kg of CO₂</strong> emissions along the Hosur Road corridor this month.
                </p>
              </div>
            </div>
            <span className="font-mono text-xl font-extrabold text-emerald-400 shrink-0">
              -58% Fuel Cost
            </span>
          </div>

          {/* Upcoming Rides Section */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Upcoming Confirmed Rides</h3>
            {bookings.filter((b) => b.status === 'confirmed').length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0D1628] border border-slate-800 text-center space-y-3">
                <Car className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">No upcoming rides scheduled.</p>
                <button
                  onClick={onFindRide}
                  className="px-4 py-2 rounded-xl bg-[#111D35] hover:bg-[#162544] text-cyan-400 font-semibold text-xs border border-cyan-500/30 cursor-pointer"
                >
                  Browse Bengaluru Rides
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bookings
                  .filter((b) => b.status === 'confirmed')
                  .map((b) => (
                    <div
                      key={b.booking_id}
                      className="p-5 rounded-2xl bg-[#0D1628] border border-slate-800 hover:border-slate-700 transition-colors space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-cyan-300 font-semibold">BOOKING #{b.booking_id}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          CONFIRMED
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <span>{b.origin_name}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{b.destination_name}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Driver: <strong className="text-white">{b.driver_name}</strong> · Vehicle: <strong className="text-white">{b.vehicle_model}</strong> ({b.registration_number})
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                        <div>
                          <span className="text-slate-400 text-[10px] block">Seats & Fare</span>
                          <span className="text-white font-bold">{b.seats_booked} Seat(s) · ₹{b.total_fare.toFixed(2)}</span>
                        </div>

                        <button
                          onClick={() => setCancelModalBooking(b)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium border border-rose-500/30 transition-colors cursor-pointer"
                        >
                          Cancel Booking
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY BOOKINGS TABLE */}
      {activeTab === 'bookings' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Route & Stops</th>
                  <th className="px-4 py-3">Driver & Vehicle</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Total Fare</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {bookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-[#162544]/60 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-cyan-300">#{b.booking_id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{b.origin_name} → {b.destination_name}</p>
                      <p className="text-[11px] text-slate-400">Pickup: {b.pickup_point}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{b.driver_name}</p>
                      <p className="text-[11px] text-slate-400">{b.vehicle_model}</p>
                    </td>
                    <td className="px-4 py-3 font-mono">{b.seats_booked}</td>
                    <td className="px-4 py-3 font-mono font-bold text-white">₹{b.total_fare.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                          b.status === 'confirmed'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : b.status === 'cancelled'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.status === 'confirmed' && (
                        <button
                          onClick={() => setCancelModalBooking(b)}
                          className="text-rose-400 hover:text-rose-300 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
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

      {/* TAB 3: PAYMENTS TABLE */}
      {activeTab === 'payments' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment Mode</th>
                  <th className="px-4 py-3">Gateway Ref</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono text-slate-300">
                {transactions.map((t) => (
                  <tr key={t.transaction_id} className="hover:bg-[#162544]/60 transition-colors">
                    <td className="px-4 py-3 text-cyan-300 font-bold">{t.transaction_id}</td>
                    <td className="px-4 py-3">#{t.booking_id}</td>
                    <td className="px-4 py-3 font-bold text-white tabular-nums">₹{t.amount.toFixed(2)}</td>
                    <td className="px-4 py-3 uppercase text-[11px]">{t.payment_method}</td>
                    <td className="px-4 py-3 text-[11px] text-slate-400 truncate max-w-[160px]">{t.gateway_reference}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.payment_status === 'success'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : t.payment_status === 'refunded'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {t.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">
                Safe Cancellation & Seat Restoration Protocol
              </span>
              <h3 className="text-lg font-bold text-white mt-1">
                Cancel Booking #{cancelModalBooking.booking_id}?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Cancelling will restore <strong>{cancelModalBooking.seats_booked} seat(s)</strong> back to driver {cancelModalBooking.driver_name}'s inventory and issue an instant simulated refund of <strong>₹{cancelModalBooking.total_fare.toFixed(2)}</strong>.
              </p>
            </div>

            {cancelError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {cancelError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Reason for Cancellation
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                onClick={() => setCancelModalBooking(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                disabled={isCancelling}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? 'Processing Refund...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

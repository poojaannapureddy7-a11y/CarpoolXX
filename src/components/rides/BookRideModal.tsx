import React, { useState } from 'react';
import { X, CheckCircle, AlertCircle, ShieldCheck, Car, User, Clock, MapPin, CreditCard, ArrowRight } from 'lucide-react';
import { Ride } from '../../types';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface BookRideModalProps {
  ride: Ride;
  preferredPickup?: string;
  preferredDropoff?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const BookRideModal: React.FC<BookRideModalProps> = ({
  ride,
  preferredPickup,
  preferredDropoff,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [seatsRequested, setSeatsRequested] = useState<number>(1);
  const [pickupPoint, setPickupPoint] = useState<string>(preferredPickup || ride.origin_name);
  const [dropoffPoint, setDropoffPoint] = useState<string>(preferredDropoff || ride.destination_name);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'wallet' | 'cash'>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<{
    bookingId: number;
    transactionId: string;
    totalFare: number;
  } | null>(null);

  const totalFare = ride.fare_per_seat * seatsRequested;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please log in as a passenger to complete this reservation.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await api.bookRide(ride.ride_id, {
        passengerId: user.user_id,
        seatsRequested,
        pickupPoint,
        dropoffPoint,
        paymentMethod,
      });

      setBookingSuccess({
        bookingId: res.booking.booking_id,
        transactionId: res.transaction.transaction_id,
        totalFare: res.booking.total_fare,
      });
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Transaction could not be completed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0D1628] border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative text-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {bookingSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                ACID Transaction Committed
              </span>
              <h3 className="text-xl font-bold text-white mt-1">Reservation Confirmed!</h3>
              <p className="text-xs text-slate-300 mt-1">
                Your seats on {ride.origin_name} with {ride.driver_name} are securely locked in the database.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#111D35] border border-slate-800 text-xs text-left space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Booking ID:</span>
                <span className="text-cyan-300 font-bold">#{bookingSuccess.bookingId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ledger TXN ID:</span>
                <span className="text-white truncate max-w-[200px]">{bookingSuccess.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Seats Reserved:</span>
                <span className="text-white">{seatsRequested} Seat(s)</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 font-semibold">
                <span className="text-slate-300">Total Settled:</span>
                <span className="text-emerald-400">₹{bookingSuccess.totalFare.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Done & Return to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleBook} className="space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Pessimistic Row-Locked Reservation (ACID)</span>
              </div>
              <h3 className="text-lg font-bold text-white">Reserve Seats on Ride #{ride.ride_id}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Driver: <strong className="text-white">{ride.driver_name}</strong> · Vehicle: <strong className="text-white">{ride.vehicle_model}</strong>
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Ride Details Card */}
            <div className="p-3.5 rounded-xl bg-[#111D35] border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Corridor Route:</span>
                <span className="font-medium text-white truncate max-w-[220px]">
                  {ride.origin_name} → {ride.destination_name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Departure Time:</span>
                <span className="font-mono text-cyan-300">
                  {new Date(ride.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Fare per Seat:</span>
                <span className="font-mono font-bold text-white">₹{ride.fare_per_seat.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Available Seats:</span>
                <span className="font-mono text-emerald-400 font-bold">{ride.available_seats} remaining</span>
              </div>
            </div>

            {/* Seat Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Number of Seats to Reserve
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].filter((num) => num <= ride.available_seats).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSeatsRequested(num)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      seatsRequested === num
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                        : 'bg-[#111D35] text-slate-300 border border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {num} {num === 1 ? 'Seat' : 'Seats'}
                  </button>
                ))}
              </div>
            </div>

            {/* Pickup / Dropoff Waypoints */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Pickup Stop
                </label>
                <select
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {preferredPickup &&
                    preferredPickup !== ride.origin_name &&
                    !(ride.stops || []).some((s) => s.stop_name === preferredPickup) && (
                      <option value={preferredPickup}>{preferredPickup} (Selected Pickup)</option>
                    )}
                  <option value={ride.origin_name}>{ride.origin_name} (Origin)</option>
                  {(ride.stops || []).map((s) => (
                    <option key={s.stop_id} value={s.stop_name}>
                      {s.stop_name} (Stop {s.stop_order})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Dropoff Stop
                </label>
                <select
                  value={dropoffPoint}
                  onChange={(e) => setDropoffPoint(e.target.value)}
                  className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {preferredDropoff &&
                    preferredDropoff !== ride.destination_name &&
                    !(ride.stops || []).some((s) => s.stop_name === preferredDropoff) && (
                      <option value={preferredDropoff}>{preferredDropoff} (Selected Drop)</option>
                    )}
                  <option value={ride.destination_name}>{ride.destination_name} (Destination)</option>
                  {(ride.stops || []).map((s) => (
                    <option key={s.stop_id} value={s.stop_name}>
                      {s.stop_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                Simulated Payment Gateway
              </label>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {(['upi', 'card', 'wallet', 'cash'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2 px-1 rounded-xl uppercase font-mono text-[11px] font-bold transition-all cursor-pointer ${
                      paymentMethod === method
                        ? 'bg-blue-600 text-white border border-cyan-400 shadow-sm'
                        : 'bg-[#111D35] text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Fare Summary & CTA */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400">Calculated Total Fare</span>
                <p className="text-xl font-black font-mono text-cyan-300">₹{totalFare.toFixed(2)}</p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {isSubmitting ? (
                  <span>Executing Transaction...</span>
                ) : (
                  <>
                    <span>Confirm & Book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Plus, Trash2, ShieldCheck, Car, Calendar, Clock, DollarSign, MapPin } from 'lucide-react';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { bengaluruNodes } from '../../data/bengaluruTransit.ts';
import { LocationSearchInput } from '../common/LocationSearchInput.tsx';

interface PublishRideModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const PublishRideModal: React.FC<PublishRideModalProps> = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const [originName, setOriginName] = useState('Electronic City Phase 1 (Infosys/Wipro Gate)');
  const [destinationName, setDestinationName] = useState('Indiranagar 100ft Road (CMH Metro)');
  const [departureTime, setDepartureTime] = useState(
    new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 16)
  );
  const [totalSeats, setTotalSeats] = useState<number>(3);
  const [farePerSeat, setFarePerSeat] = useState<number>(180);
  const [corridorName, setCorridorName] = useState('Silk Board & Hosur Rd Express');
  const [notes, setNotes] = useState('AC Electric crossover ride. No smoking. On-time departure.');
  const [stops, setStops] = useState<{ name: string; lat: number; lng: number; fare: number }[]>([
    { name: 'Central Silk Board Junction', lat: 12.917415, lng: 77.623773, fare: 110 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addStop = () => {
    setStops([...stops, { name: 'Koramangala Sony World Signal', lat: 12.935193, lng: 77.624481, fare: Math.round(farePerSeat * 0.8) }]);
  };

  const removeStop = (index: number) => {
    setStops(stops.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please log in as a verified driver to publish rides.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const oNode = bengaluruNodes.find((n) => n.name.toLowerCase() === originName.toLowerCase());
    const dNode = bengaluruNodes.find((n) => n.name.toLowerCase() === destinationName.toLowerCase());

    try {
      await api.publishRide({
        driverId: user.user_id,
        vehicleId: 1,
        originName,
        originLat: oNode?.lat || 12.839939,
        originLng: oNode?.lng || 77.677003,
        destinationName,
        destinationLat: dNode?.lat || 12.978369,
        destinationLng: dNode?.lng || 77.640836,
        departureTime: new Date(departureTime).toISOString(),
        totalSeats,
        farePerSeat,
        corridorName,
        notes,
        stops,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to publish ride.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0D1628] border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative text-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1">
              <Car className="w-4 h-4" />
              <span>Driver Corridor Publishing</span>
            </div>
            <h3 className="text-xl font-bold text-white">Publish Available Carpool</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Connect with verified passengers traveling your direction across Bengaluru corridors.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LocationSearchInput
              label="Origin Hub / Departure Point"
              value={originName}
              onChange={(val) => setOriginName(val)}
              placeholder="e.g. Manyata Tech Park, Electronic City"
              iconColor="text-cyan-400"
            />

            <LocationSearchInput
              label="Destination Hub / Arrival Point"
              value={destinationName}
              onChange={(val) => setDestinationName(val)}
              placeholder="e.g. Whitefield ITPL, Kempegowda Airport"
              iconColor="text-emerald-400"
            />
          </div>

          {/* Stops */}
          <div className="p-3.5 rounded-xl bg-[#111D35] border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Intermediate Pick-up / Drop-off Waypoints</span>
              <button
                type="button"
                onClick={addStop}
                className="text-cyan-400 hover:text-cyan-300 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Waypoint
              </button>
            </div>

            {stops.map((s, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                <input
                  type="text"
                  value={s.name}
                  onChange={(e) => {
                    const updated = [...stops];
                    updated[idx].name = e.target.value;
                    setStops(updated);
                  }}
                  className="flex-1 bg-[#080E1C] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                  <span>₹</span>
                  <input
                    type="number"
                    value={s.fare}
                    onChange={(e) => {
                      const updated = [...stops];
                      updated[idx].fare = Number(e.target.value);
                      setStops(updated);
                    }}
                    className="w-16 bg-[#080E1C] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeStop(idx)}
                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Departure Time
              </label>
              <input
                type="datetime-local"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Available Seats
              </label>
              <select
                value={totalSeats}
                onChange={(e) => setTotalSeats(Number(e.target.value))}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value={1}>1 Passenger</option>
                <option value={2}>2 Passengers</option>
                <option value={3}>3 Passengers</option>
                <option value={4}>4 Passengers</option>
                <option value={5}>5 Passengers</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Fare Per Seat (INR)
              </label>
              <input
                type="number"
                value={farePerSeat}
                onChange={(e) => setFarePerSeat(Number(e.target.value))}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Instructions & Amenities
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Electric AC crossover, non-smoking, pickup near Metro gate"
              className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Publishing Ride...' : 'Publish to Bengaluru Network'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

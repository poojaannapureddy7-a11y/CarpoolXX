import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Users,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  Zap,
  SlidersHorizontal,
  ChevronDown,
  Car,
  Filter,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Ride } from '../types';
import { BookRideModal } from '../components/rides/BookRideModal.tsx';
import { Footer } from '../components/common/Footer.tsx';
import { bengaluruNodes, keyCorridors } from '../data/bengaluruTransit.ts';
import { LocationSearchInput } from '../components/common/LocationSearchInput.tsx';

interface ExploreRidesPageProps {
  initialOrigin?: string;
  initialDestination?: string;
  initialSeats?: number;
}

export const ExploreRidesPage: React.FC<ExploreRidesPageProps> = ({
  initialOrigin = '',
  initialDestination = '',
  initialSeats = 1,
}) => {
  const [origin, setOrigin] = useState(initialOrigin);
  const [destination, setDestination] = useState(initialDestination);
  const [seats, setSeats] = useState(initialSeats);
  const [corridorFilter, setCorridorFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'compat' | 'time' | 'fare'>('compat');
  const [rides, setRides] = useState<Ride[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRideForBooking, setSelectedRideForBooking] = useState<Ride | null>(null);
  const [expandedRideId, setExpandedRideId] = useState<number | null>(null);

  const fetchRides = async () => {
    setIsLoading(true);
    try {
      const res = await api.getRides({
        origin: origin || undefined,
        destination: destination || undefined,
        seats: seats || undefined,
        corridor: corridorFilter !== 'all' ? corridorFilter : undefined,
      });
      setRides(res.rides || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();
  }, [corridorFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRides();
  };

  // Sorting
  const sortedRides = [...rides].sort((a, b) => {
    if (sortBy === 'compat') {
      return (b.compatibility_score || 0) - (a.compatibility_score || 0);
    }
    if (sortBy === 'time') {
      return new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime();
    }
    if (sortBy === 'fare') {
      return a.fare_per_seat - b.fare_per_seat;
    }
    return 0;
  });

  return (
    <div className="min-h-screen bg-[#080E1C] text-[#F8FAFC]">
      {/* Header Search Section */}
      <div className="bg-[#0A1020] border-b border-slate-800/80 py-10 px-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
              Bengaluru Commuter Grid
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
              Explore Active Bengaluru Carpools
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Browse guaranteed verified rides along Electronic City, Outer Ring Road, and Whitefield tech spines.
            </p>
          </div>

          {/* Search Inputs */}
          <form
            onSubmit={handleSearchSubmit}
            className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Pickup Location
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-cyan-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Electronic City Phase 1"
                  className="w-full bg-[#111D35] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="lg:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Destination
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-cyan-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Indiranagar 100ft Road"
                  className="w-full bg-[#111D35] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Passengers
              </label>
              <select
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value={1}>1 Seat</option>
                <option value={2}>2 Seats</option>
                <option value={3}>3 Seats</option>
                <option value={4}>4 Seats</option>
              </select>
            </div>

            <div className="lg:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Main Content & Results */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Filter and Sort Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
              Filter Corridor:
            </span>
            {['all', 'Silk Board', 'Outer Ring Road', 'Meridian', 'Central'].map((corr) => (
              <button
                key={corr}
                onClick={() => setCorridorFilter(corr)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  corridorFilter === corr
                    ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-semibold'
                    : 'bg-[#0D1628] border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {corr === 'all' ? 'All Corridors' : corr}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-[11px]">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#0D1628] border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              <option value="compat">Route Compatibility (Best Match)</option>
              <option value="time">Departure Time (Earliest First)</option>
              <option value="fare">Fare (Lowest First)</option>
            </select>
          </div>
        </div>

        {/* Results List */}
        <div className="mt-8 space-y-4">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-500 italic">
              Evaluating Bengaluru geospatial coordinates & active rides...
            </div>
          ) : sortedRides.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#0D1628] border border-slate-800 space-y-3">
              <Car className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-white">No Matching Rides Found</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                No active carpools match your specific route criteria. Try broadening your pickup location or clearing filters.
              </p>
              <button
                onClick={() => {
                  setOrigin('');
                  setDestination('');
                  setCorridorFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#111D35] hover:bg-[#162544] text-cyan-400 font-semibold text-xs border border-cyan-500/30 cursor-pointer"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            sortedRides.map((ride) => {
              const isExpanded = expandedRideId === ride.ride_id;
              return (
                <div
                  key={ride.ride_id}
                  className="rounded-2xl bg-[#0D1628] border border-slate-800/90 hover:border-slate-700 p-6 transition-all shadow-lg space-y-4"
                >
                  {/* Top Bar: Driver Info & Score */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center font-bold text-white text-sm">
                        {ride.driver_name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{ride.driver_name}</h3>
                          <span className="font-mono text-[11px] text-amber-300 font-semibold">
                            {ride.driver_rating} ★
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {ride.vehicle_model} · <span className="font-mono uppercase">{ride.registration_number}</span> · {ride.fuel_type}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      {ride.compatibility_score && (
                        <div className="px-3 py-1 rounded-xl bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold">
                          {ride.compatibility_score}% Spatial Match
                        </div>
                      )}
                      <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[#111D35] text-emerald-400 border border-slate-800">
                        {ride.available_seats} / {ride.total_seats} Seats Avail
                      </span>
                    </div>
                  </div>

                  {/* Route & Timings */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#111D35]/60 p-4 rounded-xl border border-slate-800/80">
                    <div className="md:col-span-8 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <span>{ride.origin_name}</span>
                        <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>{ride.destination_name}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Corridor: <strong className="text-slate-300">{ride.corridor_name}</strong> · Distance: <span className="font-mono">{ride.estimated_distance_km} km</span> (~{ride.estimated_duration_min}m)
                      </p>
                    </div>

                    <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-2 md:pt-0 border-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Departure</span>
                        <span className="font-mono text-sm font-bold text-white">
                          {new Date(ride.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Per Seat</span>
                        <span className="font-mono text-xl font-extrabold text-cyan-300">
                          ₹{ride.fare_per_seat}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Compatibility Explanation Note */}
                  {ride.compatibility_reason && (
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 px-1">
                      <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{ride.compatibility_reason}</span>
                    </div>
                  )}

                  {/* Accordion Waypoints */}
                  {isExpanded && ride.stops && ride.stops.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#080E1C] border border-slate-800 space-y-2 animate-in fade-in duration-150">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                        Intermediate Waypoint Schedule & Sub-fares:
                      </span>
                      <div className="space-y-1.5 text-xs font-mono">
                        {ride.stops.map((s) => (
                          <div key={s.stop_id} className="flex items-center justify-between text-slate-300 py-1 border-b border-slate-800/60 last:border-0">
                            <span className="font-sans text-white">Stop {s.stop_order}: {s.stop_name}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-slate-500">~{new Date(s.estimated_stop_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              <span className="text-cyan-400 font-bold">₹{s.fare_from_origin}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      {ride.notes && (
                        <p className="text-[11px] text-slate-400 italic pt-2 border-t border-slate-800">
                          Driver Note: "{ride.notes}"
                        </p>
                      )}
                    </div>
                  )}

                  {/* Bottom Actions */}
                  <div className="pt-2 flex items-center justify-between text-xs">
                    <button
                      onClick={() => setExpandedRideId(isExpanded ? null : ride.ride_id)}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <span>{isExpanded ? 'Hide Waypoints' : 'View Intermediate Stops'}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    <button
                      onClick={() => setSelectedRideForBooking(ride)}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Book Seat (Safe ACID)</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {selectedRideForBooking && (
        <BookRideModal
          ride={selectedRideForBooking}
          onClose={() => setSelectedRideForBooking(null)}
          onSuccess={() => {
            fetchRides();
          }}
        />
      )}

      <Footer />
    </div>
  );
};

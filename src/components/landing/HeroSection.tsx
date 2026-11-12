import React, { useState } from 'react';
import { Search, MapPin, Calendar, Users, ArrowRight, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import heroEvImage from '../../assets/images/hero_carpoolx_ev_1794490423156.jpg';
import { LocationSearchInput } from '../common/LocationSearchInput.tsx';

interface HeroSectionProps {
  onSearch: (origin: string, destination: string, seats: number) => void;
  onOfferRide: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onSearch, onOfferRide }) => {
  const [origin, setOrigin] = useState('Electronic City Phase 1');
  const [destination, setDestination] = useState('Indiranagar 100ft Road');
  const [seats, setSeats] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(origin, destination, seats);
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24 border-b border-slate-800/80">
      {/* Background Ambient Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[400px] h-[300px] bg-blue-600/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Value Proposition & Search */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Smart Mobility Architecture · Bengaluru Corridor Network</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1] text-balance">
              Move Together. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
                Go Further.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Discover smarter journeys, connect with people travelling your way, and make every ride count across Bengaluru's major tech spines.
            </p>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={() => onSearch(origin, destination, seats)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-sm shadow-lg shadow-blue-500/25 transition-all transform hover:-translate-y-0.5 cursor-pointer flex items-center gap-2"
              >
                <span>Find Your Ride</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOfferRide}
                className="px-6 py-3 rounded-xl bg-[#111D35] hover:bg-[#162544] border border-slate-700/80 hover:border-slate-600 text-slate-200 hover:text-white font-semibold text-sm transition-all cursor-pointer"
              >
                Offer a Ride
              </button>
            </div>

            {/* Micro Highlights */}
            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-800/80 text-xs text-slate-400">
              <div>
                <p className="font-bold text-white text-sm font-mono text-cyan-300">100% ACID</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Transactional Integrity</p>
              </div>
              <div>
                <p className="font-bold text-white text-sm font-mono text-cyan-300">5 Corridors</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Bengaluru Active Spines</p>
              </div>
              <div>
                <p className="font-bold text-white text-sm font-mono text-cyan-300">₹0 Overbooking</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Row-level Pessimistic Lock</p>
              </div>
            </div>
          </div>

          {/* Right Column: High-Impact 3D EV Render & Telemetry Overlay */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl shadow-cyan-950/40 group">
              <img
                src={heroEvImage}
                alt="CarpoolX Futuristic Electric Vehicle Cruising Bengaluru High-Tech Corridor"
                className="w-full h-[380px] sm:h-[420px] object-cover transition-transform duration-700 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080E1C] via-[#080E1C]/20 to-transparent" />

              {/* Floating Journey Card 1: Silk Board to Indiranagar */}
              <div className="absolute top-6 left-6 max-w-xs bg-[#0D1628]/90 backdrop-blur-md border border-cyan-500/30 rounded-xl p-3 shadow-xl animate-in fade-in slide-in-from-left duration-500">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span className="font-mono text-cyan-300 font-semibold">RIDE #01 · ACTIVE</span>
                  <span className="text-emerald-400 font-medium">Tata Nexon EV</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <span>Electronic City</span>
                  <ArrowRight className="w-3 h-3 text-cyan-400" />
                  <span>Indiranagar</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300 border-t border-slate-800/80 pt-1.5 font-mono">
                  <span>₹180 / seat</span>
                  <span className="text-cyan-400 font-bold">2 Seats Left</span>
                </div>
              </div>

              {/* Floating Telemetry Card 2: Environmental Offset */}
              <div className="absolute bottom-6 right-6 bg-[#0D1628]/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-4 py-2.5 shadow-xl flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white font-mono">142.5 kg CO₂</p>
                  <p className="text-[10px] text-slate-400">Average Commuter Monthly Offset</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Integrated Bengaluru Quick Ride Search Bar */}
        <div className="mt-10 rounded-3xl bg-gradient-to-r from-[#0C152B] via-[#0E1B38] to-[#0C152B] border-2 border-cyan-500/35 p-5 sm:p-6 shadow-2xl shadow-cyan-950/50">
          <div className="flex items-center justify-between mb-3 text-xs">
            <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Multi-Corridor Intelligent Commute Search</span>
            </span>
            <span className="text-[11px] text-cyan-300 font-mono hidden sm:inline">
              52+ City Nodes · Any Custom Address
            </span>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
            <div className="lg:col-span-4">
              <LocationSearchInput
                label="Pickup Location / Hub"
                value={origin}
                onChange={(val) => setOrigin(val)}
                placeholder="e.g. Manyata, E-City, HSR, Hebbal"
                iconColor="text-cyan-400"
              />
            </div>

            <div className="lg:col-span-4">
              <LocationSearchInput
                label="Destination / Arrival Hub"
                value={destination}
                onChange={(val) => setDestination(val)}
                placeholder="e.g. Whitefield ITPL, Kempegowda Airport"
                iconColor="text-emerald-400"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 uppercase tracking-wider">
                Seats Needed
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-cyan-400 absolute left-3 top-3" />
                <select
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full bg-[#080E1C] border border-slate-700/90 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
                >
                  <option value={1}>1 Seat</option>
                  <option value={2}>2 Seats</option>
                  <option value={3}>3 Seats</option>
                  <option value={4}>4 Seats</option>
                </select>
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 cursor-pointer transform hover:-translate-y-0.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Find Carpools</span>
              </button>
            </div>
          </form>

          {/* Quick Route Suggestions */}
          <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center gap-2 flex-wrap text-[11px]">
            <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Popular Corridors:</span>
            {[
              { from: 'Manyata Tech Park (Nagawara ORR)', to: 'Electronic City Phase 1 (Infosys/Wipro Gate)', label: 'Manyata → E-City' },
              { from: 'Whitefield ITPL (International Tech Park)', to: 'Koramangala Sony World Signal', label: 'Whitefield → Koramangala' },
              { from: 'Kempegowda International Airport (BLR T1/T2)', to: 'Bellandur RMZ EcoSpace (ORR)', label: 'BLR Airport → EcoSpace' },
              { from: 'HSR Layout Sector 1 (27th Main)', to: 'Kadubeesanahalli (Prestige Tech Park)', label: 'HSR → Prestige Tech' },
              { from: 'Hebbal Flyover / Esteem Mall', to: 'Whitefield ITPL (International Tech Park)', label: 'Hebbal → Whitefield' },
            ].map((route, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setOrigin(route.from);
                  setDestination(route.to);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#111D35]/80 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-200 border border-slate-700/60 hover:border-cyan-500/40 transition-colors cursor-pointer text-[10px] font-medium"
              >
                {route.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

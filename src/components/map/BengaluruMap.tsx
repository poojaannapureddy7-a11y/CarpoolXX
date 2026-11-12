import React, { useState } from 'react';
import { MapPin, Navigation, Compass, Layers, ShieldCheck, ArrowRight, Zap, AlertCircle } from 'lucide-react';
import { bengaluruNodes, keyCorridors } from '../../data/bengaluruTransit.ts';

interface BengaluruMapProps {
  selectedOrigin?: string;
  selectedDestination?: string;
  onSelectCorridor?: (from: string, to: string) => void;
}

export const BengaluruMap: React.FC<BengaluruMapProps> = ({
  selectedOrigin,
  selectedDestination,
  onSelectCorridor,
}) => {
  const [activeCorridorId, setActiveCorridorId] = useState<string>('corr-01');
  const [tomtomKey, setTomtomKey] = useState<string>('');
  const [showTomtomConfig, setShowTomtomConfig] = useState<boolean>(false);

  const activeCorridor = keyCorridors.find((c) => c.id === activeCorridorId) || keyCorridors[0];

  // SVG coordinate transformation for Bengaluru bounding box
  // Lat: 12.82 to 13.12 (approx 0.30 deg)
  // Lng: 77.52 to 77.78 (approx 0.26 deg)
  const minLat = 12.82;
  const maxLat = 13.12;
  const minLng = 77.52;
  const maxLng = 77.78;

  const toSvgX = (lng: number) => ((lng - minLng) / (maxLng - minLng)) * 560 + 20;
  const toSvgY = (lat: number) => (1 - (lat - minLat) / (maxLat - minLat)) * 420 + 20;

  return (
    <div className="rounded-2xl bg-[#0D1628] border border-slate-800/90 overflow-hidden shadow-2xl">
      {/* Map Header */}
      <div className="px-6 py-4 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">Bengaluru Intelligent Transit Network</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Geospatial route vectors across major tech corridors · Live corridor telemetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTomtomConfig(!showTomtomConfig)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111D35] hover:bg-[#162544] border border-slate-700 text-xs text-slate-300 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>TomTom API Key</span>
          </button>
        </div>
      </div>

      {showTomtomConfig && (
        <div className="bg-[#111D35]/90 border-b border-cyan-500/20 px-6 py-3.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              Configured with native Bengaluru GIS coordinates. You can provide your personal TomTom Maps Key for live vector tiles.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Paste TOMTOM_API_KEY"
              value={tomtomKey}
              onChange={(e) => setTomtomKey(e.target.value)}
              className="bg-[#080E1C] border border-slate-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 w-48 font-mono"
            />
            <button
              onClick={() => {
                alert('TomTom Key saved for this session.');
                setShowTomtomConfig(false);
              }}
              className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Corridor Segment Selector */}
      <div className="bg-[#090F1E] px-6 py-3 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto text-xs">
        <span className="text-slate-500 font-semibold text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0">
          Corridor:
        </span>
        {keyCorridors.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setActiveCorridorId(c.id);
              if (onSelectCorridor) onSelectCorridor(c.from, c.to);
            }}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer font-medium text-xs ${
              activeCorridorId === c.id
                ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-semibold shadow-sm'
                : 'bg-[#111D35]/50 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Visual Canvas Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
        {/* Interactive SVG City Canvas */}
        <div className="lg:col-span-2 relative bg-[#070C18] p-4 flex items-center justify-center min-h-[360px] border-b lg:border-b-0 lg:border-r border-slate-800/80">
          <svg viewBox="0 0 600 460" className="w-full h-auto max-h-[440px] drop-shadow-md select-none">
            {/* Dark grid background lines */}
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#16223B" strokeWidth="0.5" />
              </pattern>
              <linearGradient id="routeGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity="1" />
              </linearGradient>
            </defs>

            <rect width="600" height="460" fill="url(#grid)" />

            {/* City Boundary Contour (Bengaluru Ring Road) */}
            <circle cx="300" cy="230" r="170" fill="none" stroke="#1B2844" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="300" cy="230" r="80" fill="none" stroke="#1A2A48" strokeWidth="1" />

            {/* Highway Corridors */}
            {/* Outer Ring Road Spine */}
            <path
              d="M 180 80 Q 240 180 340 190 T 460 210 T 360 360"
              fill="none"
              stroke="#1E3A8A"
              strokeWidth="2.5"
              strokeOpacity="0.5"
            />

            {/* Elevated Hosur Road Expressway */}
            <path
              d="M 340 190 L 370 270 L 400 370"
              fill="none"
              stroke="#0E7490"
              strokeWidth="3"
              strokeOpacity="0.7"
            />

            {/* Active Highlighted Route */}
            {activeCorridorId === 'corr-01' && (
              <path
                d="M 400 370 L 370 270 L 340 190"
                fill="none"
                stroke="url(#routeGlow)"
                strokeWidth="4"
                strokeLinecap="round"
                className="animate-pulse"
              />
            )}
            {activeCorridorId === 'corr-02' && (
              <path
                d="M 460 210 L 390 230 L 350 250"
                fill="none"
                stroke="url(#routeGlow)"
                strokeWidth="4"
                strokeLinecap="round"
                className="animate-pulse"
              />
            )}
            {activeCorridorId === 'corr-03' && (
              <path
                d="M 280 90 L 340 190 L 370 270 L 400 370"
                fill="none"
                stroke="url(#routeGlow)"
                strokeWidth="4"
                strokeLinecap="round"
                className="animate-pulse"
              />
            )}
            {activeCorridorId === 'corr-04' && (
              <path
                d="M 230 330 L 290 280 L 310 200"
                fill="none"
                stroke="url(#routeGlow)"
                strokeWidth="4"
                strokeLinecap="round"
                className="animate-pulse"
              />
            )}

            {/* Nodes */}
            {bengaluruNodes.map((node) => {
              const x = toSvgX(node.lng);
              const y = toSvgY(node.lat);
              const isOrigin = selectedOrigin && selectedOrigin.toLowerCase().includes(node.name.toLowerCase());
              const isDest = selectedDestination && selectedDestination.toLowerCase().includes(node.name.toLowerCase());
              const isHighlighted = isOrigin || isDest || node.name.includes(activeCorridor.from) || node.name.includes(activeCorridor.to);

              return (
                <g key={node.id} className="cursor-pointer group">
                  {isHighlighted && (
                    <circle cx={x} cy={y} r="14" fill="#22D3EE" fillOpacity="0.2" className="animate-ping" />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHighlighted ? '7' : '4.5'}
                    fill={isHighlighted ? '#22D3EE' : '#3B82F6'}
                    stroke="#080E1C"
                    strokeWidth="2"
                  />
                  <text
                    x={x + 9}
                    y={y + 3}
                    fill={isHighlighted ? '#F8FAFC' : '#94A3B8'}
                    fontSize={isHighlighted ? '11' : '9.5'}
                    fontWeight={isHighlighted ? 'bold' : 'normal'}
                    fontFamily="sans-serif"
                    className="pointer-events-none"
                  >
                    {node.name.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Map Overlay Badge */}
          <div className="absolute bottom-3 left-3 bg-[#080E1C]/80 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] text-slate-400 font-mono">
            GPS: 12.9716° N, 77.5946° E · Bengaluru Urban
          </div>
        </div>

        {/* Corridor Telemetry Panel */}
        <div className="p-6 bg-[#0D1628] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-mono text-cyan-400">{activeCorridor.id.toUpperCase()}</span>
              <span className="text-[11px] text-emerald-400 font-medium">Optimal Carpool Route</span>
            </div>
            <h4 className="text-base font-bold text-white mb-1">{activeCorridor.name}</h4>
            <div className="flex items-center gap-2 text-xs text-slate-300 mt-2">
              <span className="font-medium text-white">{activeCorridor.from}</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-medium text-white">{activeCorridor.to}</span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#111D35] border border-slate-800">
                <span className="text-[11px] text-slate-400">Total Distance</span>
                <p className="text-lg font-bold font-mono text-white mt-0.5">{activeCorridor.distanceKm} km</p>
              </div>
              <div className="p-3 rounded-xl bg-[#111D35] border border-slate-800">
                <span className="text-[11px] text-slate-400">Peak Travel Time</span>
                <p className="text-lg font-bold font-mono text-cyan-300 mt-0.5">{activeCorridor.currentDurationMin} min</p>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-[#111D35] border border-slate-800">
                <span className="text-[11px] text-slate-400">Traffic Congestion Index</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs font-semibold text-amber-300">{activeCorridor.congestionLevel}</span>
                  <span className="text-[10px] text-slate-400">Free-flow: {activeCorridor.freeFlowMin}m</span>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-blue-950/30 border border-blue-500/20">
              <div className="flex items-center gap-2 text-xs text-cyan-300 font-semibold mb-1">
                <Zap className="w-3.5 h-3.5" />
                <span>Commuter Recommendation</span>
              </div>
              <p className="text-xs text-slate-300">
                Depart around <strong className="text-white">{activeCorridor.recommendedDeparture}</strong> to save up to 25 minutes on this corridor.
              </p>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-slate-800">
            <button
              onClick={() => {
                if (onSelectCorridor) onSelectCorridor(activeCorridor.from, activeCorridor.to);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-xs transition-all shadow-md shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Find Rides Along This Corridor</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

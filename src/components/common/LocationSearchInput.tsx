import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, Building2, Train, Home, Plane, Navigation, ChevronDown, Check } from 'lucide-react';
import { bengaluruNodes, BengaluruNode } from '../../data/bengaluruTransit.ts';

interface LocationSearchInputProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  iconColor?: string;
}

export const LocationSearchInput: React.FC<LocationSearchInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Type any city place, tech park, or landmark...',
  className = '',
  iconColor = 'text-cyan-400',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(value);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchQuery(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredNodes = bengaluruNodes.filter((node) => {
    const matchesSearch =
      node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.zone.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'all' || node.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: BengaluruNode['category']) => {
    switch (category) {
      case 'tech_park':
        return <Building2 className="w-3.5 h-3.5 text-cyan-400" />;
      case 'metro_transit':
        return <Train className="w-3.5 h-3.5 text-emerald-400" />;
      case 'airport_rail':
        return <Plane className="w-3.5 h-3.5 text-amber-400" />;
      case 'residential':
        return <Home className="w-3.5 h-3.5 text-indigo-400" />;
      case 'arterial_junction':
      default:
        return <Navigation className="w-3.5 h-3.5 text-rose-400" />;
    }
  };

  const handleSelect = (nodeName: string) => {
    onChange(nodeName);
    setSearchQuery(nodeName);
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    onChange(val);
    setIsOpen(true);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
            {label}
          </label>
          <span className="text-[10px] text-cyan-400 font-mono">52+ Hubs or Custom</span>
        </div>
      )}

      <div className="relative group">
        <MapPin
          className={`w-4 h-4 ${iconColor} absolute left-3 top-1/2 -translate-y-1/2 transition-transform duration-200 group-focus-within:scale-110`}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full bg-[#0D1628]/95 border border-slate-700/80 hover:border-slate-600 rounded-xl pl-9 pr-9 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 transition-all shadow-inner"
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-cyan-400' : ''}`} />
        </button>
      </div>

      {/* Suggestion Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-50 bg-[#0A1122]/98 backdrop-blur-xl border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-950/50 p-2 text-slate-200 animate-in fade-in slide-in-from-top-2 duration-150 max-h-80 flex flex-col">
          {/* Quick Category Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800/80 text-[10px] scrollbar-none px-1">
            {[
              { id: 'all', label: 'All 52+ Hubs' },
              { id: 'tech_park', label: 'Tech Parks & SEZ' },
              { id: 'metro_transit', label: 'Metro Stations' },
              { id: 'airport_rail', label: 'Airport & Rail' },
              { id: 'residential', label: 'Residential' },
              { id: 'arterial_junction', label: 'Major Junctions' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-[#111D35] text-slate-400 hover:text-white hover:bg-[#162544]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Custom user typed place notice */}
          {searchQuery && !bengaluruNodes.some((n) => n.name.toLowerCase() === searchQuery.toLowerCase()) && (
            <div
              onClick={() => {
                onChange(searchQuery);
                setIsOpen(false);
              }}
              className="mt-2 p-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30 hover:bg-cyan-900/30 text-xs text-cyan-300 flex items-center justify-between cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2">
                <Navigation className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <div>
                  <p className="font-semibold text-white">Use Custom Place: "{searchQuery}"</p>
                  <p className="text-[10px] text-cyan-400/80">Search or publish with this custom address</p>
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-mono">Custom</span>
            </div>
          )}

          {/* Node items list */}
          <div className="overflow-y-auto space-y-1 mt-1 pr-1 flex-1">
            {filteredNodes.length > 0 ? (
              filteredNodes.map((node) => {
                const isSelected = value.toLowerCase() === node.name.toLowerCase();
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleSelect(node.name)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/15 text-white border border-cyan-500/40 shadow-sm'
                        : 'text-slate-300 hover:bg-[#111D35] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="p-1 rounded-lg bg-[#162544] shrink-0">
                        {getCategoryIcon(node.category)}
                      </div>
                      <div className="truncate">
                        <p className="font-medium text-white truncate text-xs">{node.name}</p>
                        <p className="text-[10px] text-slate-400 truncate flex items-center gap-1.5">
                          <span>{node.zone}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-amber-400/90 font-mono">~{node.avgDelayMin}m avg peak delay</span>
                        </p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0 ml-2" />}
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs text-slate-400">
                <p>No preset matching "{searchQuery}"</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  You can still press Enter or click the custom place button above to use it anywhere!
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

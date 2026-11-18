import React, { useState, useEffect } from 'react';
import {
  Users,
  Compass,
  Layers,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Send,
  Zap,
  Database,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';
import { CarpoolGroup, IssueReport } from '../../types';
import { PrivilegedAuthGate } from '../../components/auth/PrivilegedAuthGate.tsx';

interface CoordinatorDashboardProps {
  onNavigateHome?: () => void;
}

export const CoordinatorDashboard: React.FC<CoordinatorDashboardProps> = ({ onNavigateHome = () => {} }) => {
  const { user, openSqlWorkbench } = useAuth();

  if (!user || user.role !== 'coordinator') {
    return <PrivilegedAuthGate requiredRole="coordinator" onNavigateHome={onNavigateHome} />;
  }

  const [activeTab, setActiveTab] = useState<'overview' | 'matching' | 'groups' | 'issues'>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [groups, setGroups] = useState<CarpoolGroup[]>([]);
  const [issues, setIssues] = useState<IssueReport[]>([]);
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [matchResults, setMatchResults] = useState<any[]>([]);
  const [resolutionModalIssue, setResolutionModalIssue] = useState<IssueReport | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [ovRes, reqRes, grpRes, issRes] = await Promise.all([
        api.getCoordinatorOverview(),
        api.getCoordinatorRequests(),
        api.getCoordinatorGroups(),
        api.getCoordinatorIssues(),
      ]);
      setOverview(ovRes);
      setRequests(reqRes.requests || []);
      setGroups(grpRes.groups || []);
      setIssues(issRes.issues || []);
      if (reqRes.requests && reqRes.requests.length > 0 && !selectedReq) {
        setSelectedReq(reqRes.requests[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // When selected request changes, calculate matches
  useEffect(() => {
    if (selectedReq) {
      api.getCoordinatorMatches({
        pickupLat: selectedReq.pickup_lat,
        pickupLng: selectedReq.pickup_lng,
        dropoffLat: selectedReq.destination_lat,
        dropoffLng: selectedReq.destination_lng,
        departureTime: selectedReq.travel_date,
        seatsRequested: selectedReq.seats_requested,
      }).then((res) => {
        setMatchResults(res.matches || []);
      });
    }
  }, [selectedReq]);

  const handleResolveIssue = async () => {
    if (!resolutionModalIssue) return;
    try {
      await api.resolveIssue(resolutionModalIssue.issue_id, resolutionNotes);
      setResolutionModalIssue(null);
      setActionSuccess(`Issue #${resolutionModalIssue.issue_id} resolved.`);
      loadData();
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to resolve issue');
    }
  };

  const handleRecommendMatch = (ride: any) => {
    setActionSuccess(`Recommended pairing for ${selectedReq?.passenger_name} with driver ${ride.driver_name} along ${ride.corridor_name}! Group invitation dispatched.`);
    setTimeout(() => setActionSuccess(null), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
            Operational Hub · Carpool Coordinator
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Coordination Desk · {user?.full_name || 'Priya Nair'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Supervising Bengaluru Commuter Corridors · Matching & Conflict Resolution Cell
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <button
            onClick={openSqlWorkbench}
            className="px-4 py-2.5 rounded-xl bg-[#111D35] hover:bg-[#162544] border border-cyan-500/40 text-cyan-300 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Launch DBMS Studio</span>
          </button>
          <button
            onClick={() => setActiveTab('matching')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 cursor-pointer flex items-center gap-2"
          >
            <Compass className="w-4 h-4" />
            <span>Launch Spatial Matcher</span>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 shrink-0 text-cyan-400" />
          <span>{actionSuccess}</span>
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
          onClick={() => setActiveTab('matching')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'matching'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Spatial Matching Matrix ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'groups'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Active Carpool Groups ({groups.length})
        </button>
        <button
          onClick={() => setActiveTab('issues')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'issues'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Operational Tickets ({issues.filter((i) => i.status !== 'resolved').length})
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Pending Requests</span>
              <p className="text-2xl font-bold font-mono text-cyan-300 mt-1 tabular-nums">{requests.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Active Groups</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{groups.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Confirmed Bookings</span>
              <p className="text-2xl font-bold font-mono text-emerald-400 mt-1 tabular-nums">{overview?.confirmedBookings || 5}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Open Issue Reports</span>
              <p className="text-2xl font-bold font-mono text-amber-300 mt-1 tabular-nums">
                {issues.filter((i) => i.status !== 'resolved').length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800 col-span-2 lg:col-span-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Rides Monitored</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{overview?.totalRidesMonitored || 5}</p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0D1628] border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Pending Commuter Pairing Queue</h3>
                <p className="text-xs text-slate-400">
                  Unassigned corporate travel requests awaiting coordinator match recommendation.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('matching')}
                className="text-xs text-cyan-400 hover:underline font-semibold"
              >
                Open Matching Matrix →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {requests.map((req) => (
                <div
                  key={req.request_id}
                  onClick={() => {
                    setSelectedReq(req);
                    setActiveTab('matching');
                  }}
                  className="p-4 rounded-xl bg-[#111D35] border border-slate-800 hover:border-cyan-500/40 transition-all cursor-pointer space-y-2 group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-cyan-300 font-bold">{req.request_id}</span>
                    <span className="text-slate-400 text-[10px] font-mono">{req.seats_requested} Seat(s)</span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {req.passenger_name}
                    </h4>
                    <p className="text-[11px] text-slate-400">{req.pickup_location} → {req.destination_location}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[140px]">{req.preferred_corridor}</span>
                    <span className="text-cyan-400 font-semibold group-hover:translate-x-1 transition-transform">
                      Pair →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SPATIAL MATCHING MATRIX */}
      {activeTab === 'matching' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Request Queue */}
          <div className="lg:col-span-4 rounded-2xl bg-[#0D1628] border border-slate-800 p-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Select Passenger Request
            </h4>
            {requests.map((req) => (
              <div
                key={req.request_id}
                onClick={() => setSelectedReq(req)}
                className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                  selectedReq?.request_id === req.request_id
                    ? 'bg-cyan-950/40 border-cyan-500 shadow-sm'
                    : 'bg-[#111D35]/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-cyan-300">{req.request_id}</span>
                  <span className="text-[10px] text-emerald-400 font-semibold uppercase">{req.status}</span>
                </div>
                <h5 className="text-xs font-bold text-white">{req.passenger_name}</h5>
                <p className="text-[11px] text-slate-300">{req.pickup_location} → {req.destination_location}</p>
                <p className="text-[10px] text-slate-500 font-mono">
                  {new Date(req.travel_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {req.seats_requested} Seat(s)
                </p>
              </div>
            ))}
          </div>

          {/* Right Column: Ranked Matches */}
          <div className="lg:col-span-8 rounded-2xl bg-[#0D1628] border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">Algorithmic Corridor Match Results</h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Target: <strong className="text-white">{selectedReq?.passenger_name}</strong> ({selectedReq?.pickup_location} → {selectedReq?.destination_location})
                </p>
              </div>

              <span className="text-xs font-mono text-cyan-400">
                {matchResults.length} Candidate Rides
              </span>
            </div>

            <div className="space-y-4">
              {matchResults.map((item) => (
                <div
                  key={item.ride.ride_id}
                  className="p-4 rounded-xl bg-[#111D35] border border-slate-800 hover:border-slate-700 transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-cyan-300 font-bold text-xs">RIDE #{item.ride.ride_id}</span>
                        <span className="text-xs font-bold text-white">{item.ride.origin_name} → {item.ride.destination_name}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Driver: <strong className="text-slate-200">{item.ride.driver_name}</strong> · Vehicle: {item.ride.vehicle_model} · Dep: {new Date(item.ride.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="px-2.5 py-1 rounded-lg bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-mono font-bold text-xs inline-block">
                        {item.compatibilityScore}% Match
                      </div>
                      <span className="block text-[10px] text-slate-400 mt-0.5">{item.ride.available_seats} Seats Avail</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#080E1C] border border-slate-800 text-xs text-slate-300">
                    <span className="text-slate-500 font-semibold text-[10px] uppercase block mb-0.5">
                      Geospatial & Time Compatibility Breakdown:
                    </span>
                    <p className="text-[11px] text-cyan-200">{item.compatibilityReason}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-mono text-white font-bold">₹{item.ride.fare_per_seat} / seat</span>
                    <button
                      onClick={() => handleRecommendMatch(item.ride)}
                      className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      Recommend Match
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVE CARPOOL GROUPS */}
      {activeTab === 'groups' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((g) => (
            <div key={g.group_id} className="p-5 rounded-2xl bg-[#0D1628] border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-cyan-300 text-xs font-bold">GROUP #{g.group_id}</span>
                  <h4 className="text-sm font-bold text-white mt-0.5">{g.group_name}</h4>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 uppercase font-mono">
                  {g.status}
                </span>
              </div>

              <div className="text-xs text-slate-300 space-y-1 bg-[#111D35] p-3 rounded-xl border border-slate-800">
                <p><span className="text-slate-500">Corridor:</span> {g.corridor_name}</p>
                <p><span className="text-slate-500">Designated Driver:</span> <strong className="text-white">{g.driver_name}</strong> ({g.vehicle_model})</p>
                <p><span className="text-slate-500">Coordinator:</span> {g.coordinator_name || 'Priya Nair'}</p>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Active Commuter Members:
                </span>
                <div className="space-y-1.5">
                  {g.members.map((m) => (
                    <div key={m.member_id} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#080E1C] text-xs">
                      <span className="font-medium text-white">{m.passenger_name}</span>
                      <span className="font-mono text-cyan-400">{m.seats} Seat(s)</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: OPERATIONAL TICKETS */}
      {activeTab === 'issues' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Issue ID</th>
                    <th className="px-4 py-3">Reporter</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300 font-sans">
                  {issues.map((i) => (
                    <tr key={i.issue_id} className="hover:bg-[#162544]/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-300">#{i.issue_id}</td>
                      <td className="px-4 py-3 font-medium text-white">{i.reporter_name}</td>
                      <td className="px-4 py-3 capitalize font-mono text-[11px]">{i.category.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-slate-300 max-w-xs">{i.description}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            i.severity === 'high' || i.severity === 'critical'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {i.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            i.status === 'resolved'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                          }`}
                        >
                          {i.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {i.status !== 'resolved' ? (
                          <button
                            onClick={() => {
                              setResolutionModalIssue(i);
                              setResolutionNotes('');
                            }}
                            className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 text-[11px] font-semibold border border-cyan-500/30 cursor-pointer"
                          >
                            Resolve Ticket
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Resolution Modal */}
      {resolutionModalIssue && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1628] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-cyan-400 uppercase tracking-wider">
                Coordinator Operational Resolution
              </span>
              <h3 className="text-lg font-bold text-white mt-1">
                Resolve Ticket #{resolutionModalIssue.issue_id}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Issue: <strong>{resolutionModalIssue.description}</strong>
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Operational Resolution Notes
              </label>
              <textarea
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="e.g. Coordinated alternative pickup at Silk Board flyover exit; passenger accommodated on subsequent vehicle."
                rows={3}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                onClick={() => setResolutionModalIssue(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleResolveIssue}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
              >
                Mark as Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

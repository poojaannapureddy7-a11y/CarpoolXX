import React, { useState, useEffect } from 'react';
import {
  Users,
  Car,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  Activity,
  FileText,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  Terminal,
  Database,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';
import { User, Booking, Transaction, AuditLog } from '../../types';
import { PrivilegedAuthGate } from '../../components/auth/PrivilegedAuthGate.tsx';

interface AdminDashboardProps {
  onNavigateHome?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateHome = () => {} }) => {
  const { openSqlWorkbench, user } = useAuth();

  if (!user || user.role !== 'admin') {
    return <PrivilegedAuthGate requiredRole="admin" onNavigateHome={onNavigateHome} />;
  }

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'bookings' | 'transactions' | 'reports' | 'audit'>('overview');
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [reportData, setReportData] = useState<any>(null);
  const [activeReportType, setActiveReportType] = useState('corridor_summary');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [statsRes, usersRes, bRes, txRes, logsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(userRoleFilter, userSearchQuery),
        api.getPassengerBookings(8), // Sample query for table
        api.getPassengerTransactions(8),
        api.getAdminAuditLogs(),
      ]);
      setStats(statsRes);
      setUsers(usersRes.users || []);
      setBookings(bRes.bookings || []);
      setTransactions(txRes.transactions || []);
      setAuditLogs(logsRes.logs || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [userRoleFilter, userSearchQuery]);

  useEffect(() => {
    api.getAdminReport(activeReportType).then((res) => setReportData(res)).catch(() => {});
  }, [activeReportType]);

  const handleToggleUser = async (userId: number, currentStatus: boolean) => {
    try {
      const res = await api.toggleUserStatus(userId, !currentStatus);
      setStatusMessage(res.message);
      loadData();
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Status change failed');
    }
  };

  return (
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
            System Administration & Control Center
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Platform Master Console
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            RDBMS Audit Node · Master Database: carpoolx · Role: Super Administrator
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={openSqlWorkbench}
            className="px-4 py-2.5 rounded-xl bg-[#111D35] hover:bg-[#162544] border border-cyan-500/40 text-cyan-300 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Launch SQL Workbench</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 shrink-0 text-cyan-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 text-xs overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'overview'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          System Overview
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'users'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          User Management ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'reports'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Database Reports
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`py-2.5 px-4 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'audit'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          Audit Logs
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* KPI Matrix */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Total Users</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{stats?.totalUsers || 12}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Verified Drivers</span>
              <p className="text-2xl font-bold font-mono text-cyan-300 mt-1 tabular-nums">{stats?.totalDrivers || 4}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Active Rides</span>
              <p className="text-2xl font-bold font-mono text-emerald-400 mt-1 tabular-nums">{stats?.activeRides || 5}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Confirmed Bookings</span>
              <p className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{stats?.confirmedBookings || 5}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Gross Revenue</span>
              <p className="text-2xl font-bold font-mono text-cyan-400 mt-1 tabular-nums">
                ₹{stats?.totalTransactionValue?.toFixed(2) || '1,310.00'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1628] border border-slate-800 col-span-2 lg:col-span-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Total CO₂ Saved</span>
              <p className="text-2xl font-bold font-mono text-emerald-300 mt-1 tabular-nums">
                {stats?.totalCarbonSavedKg || 440.6} kg
              </p>
            </div>
          </div>

          {/* Monthly Trends Chart */}
          <div className="rounded-2xl bg-[#0D1628] border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Monthly Booking Growth Trends</h3>
                <p className="text-xs text-slate-400">Database-backed reservation cadence across Bengaluru corridors</p>
              </div>
              <span className="font-mono text-xs text-cyan-400">+18% MoM Velocity</span>
            </div>

            <div className="h-48 flex items-end justify-between gap-4 pt-6 px-4">
              {stats?.monthlyTrends?.map((item: any, idx: number) => {
                const heightPercent = Math.round((item.bookings / 240) * 100);
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <span className="text-[10px] font-mono text-slate-400 group-hover:text-cyan-300 transition-colors">
                      {item.bookings}
                    </span>
                    <div className="w-full max-w-[48px] bg-slate-800 rounded-t-lg h-36 flex items-end overflow-hidden">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full bg-gradient-to-t from-blue-600 to-cyan-400 rounded-t-lg transition-all duration-500 group-hover:from-blue-500 group-hover:to-cyan-300"
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-300">{item.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0D1628] p-4 rounded-xl border border-slate-800">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Search user name or email..."
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto overflow-x-auto text-xs">
              {(['all', 'passenger', 'driver', 'coordinator', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    userRoleFilter === r
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-[#111D35] text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">User ID</th>
                    <th className="px-4 py-3">Full Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Access Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {users.map((u) => (
                    <tr key={u.user_id} className="hover:bg-[#162544]/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-300">#{u.user_id}</td>
                      <td className="px-4 py-3 font-semibold text-white">{u.full_name}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">{u.email}</td>
                      <td className="px-4 py-3 capitalize">
                        <span className="font-mono text-[11px] font-semibold text-cyan-200">{u.role}</span>
                      </td>
                      <td className="px-4 py-3 font-mono">{u.rating} ★</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            u.is_active
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-rose-950 text-rose-300 border border-rose-800'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleToggleUser(u.user_id, u.is_active)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            u.is_active
                              ? 'text-rose-400 hover:bg-rose-500/15'
                              : 'text-emerald-400 hover:bg-emerald-500/15'
                          }`}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveReportType('corridor_summary')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeReportType === 'corridor_summary'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-[#111D35] text-slate-300 hover:text-white'
              }`}
            >
              Corridor Performance Report
            </button>
            <button
              onClick={() => setActiveReportType('driver_performance')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeReportType === 'driver_performance'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-[#111D35] text-slate-300 hover:text-white'
              }`}
            >
              Driver Settlements Report
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold text-white">{reportData?.title || 'Report Output'}</h3>
              <span className="text-[11px] font-mono text-cyan-400">Database Engine Query</span>
            </div>
            <div className="overflow-x-auto">
              {reportData?.rows && reportData.rows.length > 0 && (
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#111D35] text-slate-300 font-mono border-b border-slate-800">
                    <tr>
                      {Object.keys(reportData.rows[0]).map((col) => (
                        <th key={col} className="px-4 py-2.5 capitalize whitespace-nowrap">
                          {col.replace('_', ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300 font-mono">
                    {reportData.rows.map((row: any, idx: number) => (
                      <tr key={idx} className="hover:bg-[#162544]/60 transition-colors">
                        {Object.values(row).map((val: any, colIdx) => (
                          <td key={colIdx} className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                            {String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0D1628] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left font-mono">
              <thead className="bg-[#111D35] text-slate-300 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Log ID</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Entity Type</th>
                  <th className="px-4 py-3">Entity ID</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {auditLogs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-[#162544]/60 transition-colors">
                    <td className="px-4 py-3 font-bold text-cyan-300">#{log.log_id}</td>
                    <td className="px-4 py-3 text-white font-bold">{log.action}</td>
                    <td className="px-4 py-3">{log.user_name || 'System Admin'}</td>
                    <td className="px-4 py-3 text-cyan-200">{log.entity_type}</td>
                    <td className="px-4 py-3">{log.entity_id}</td>
                    <td className="px-4 py-3 text-slate-400">{log.ip_address}</td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Car, ChevronDown, UserCheck, LogOut, LayoutDashboard, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserRole } from '../../types';
import { DbStatusBadge } from './DbStatusBadge.tsx';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { user, role, switchRole, logout, openLoginModal, openRegisterModal, openSqlWorkbench } = useAuth();
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const roleLabels: Record<UserRole, string> = {
    passenger: 'Passenger',
    driver: 'Driver',
    coordinator: 'Coordinator',
    admin: 'Administrator',
  };

  const handleRoleSelect = (targetRole: UserRole) => {
    if (targetRole === 'coordinator' && role !== 'coordinator') {
      setRoleDropdownOpen(false);
      openLoginModal('coordinator');
      return;
    }
    if (targetRole === 'admin' && role !== 'admin') {
      setRoleDropdownOpen(false);
      openLoginModal('admin');
      return;
    }
    switchRole(targetRole);
    setRoleDropdownOpen(false);
    onNavigate('dashboard');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#080E1C]/90 backdrop-blur-md border-b border-slate-800/80 px-6 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* ZONE 1: Single element brand wordmark */}
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left text-lg font-bold tracking-tight text-white hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Car className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-white">
            CARPOOL<span className="text-cyan-400">X</span>
          </span>
        </button>

        {/* ZONE 2: 4-5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            onClick={() => onNavigate('landing')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-white cursor-pointer ${
              currentView === 'landing' ? 'text-cyan-400 font-semibold' : 'text-slate-300'
            }`}
          >
            Home
          </button>
          <button
            onClick={() => onNavigate('explore')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-white cursor-pointer ${
              currentView === 'explore' ? 'text-cyan-400 font-semibold' : 'text-slate-300'
            }`}
          >
            Explore Rides
          </button>
          <button
            onClick={() => onNavigate('corridors')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-white cursor-pointer ${
              currentView === 'corridors' ? 'text-cyan-400 font-semibold' : 'text-slate-300'
            }`}
          >
            Bengaluru Corridors
          </button>
          <button
            onClick={openSqlWorkbench}
            className="flex items-center gap-1.5 text-slate-300 hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            DBMS Studio
          </button>
          {user && (
            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 hover:text-white cursor-pointer ${
                currentView === 'dashboard' ? 'text-cyan-400 font-semibold' : 'text-slate-300'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-cyan-400" />
              {roleLabels[role]} Console
            </button>
          )}
        </nav>

        {/* ZONE 3: 1 Primary Action & Profile Switcher */}
        <div className="flex items-center gap-3 shrink-0">
          <DbStatusBadge />

          {user ? (
            <div className="relative">
              <button
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111D35] hover:bg-[#162544] border border-slate-700/80 text-xs font-medium text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <div className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-[10px]">
                  {user.full_name.charAt(0)}
                </div>
                <span className="hidden sm:inline font-medium">{user.full_name.split(' ')[0]}</span>
                <span className="text-slate-500 text-[10px]">·</span>
                <span className="text-cyan-400 capitalize text-[11px] font-semibold">{role}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#0D1628] border border-slate-700/90 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-2 border-b border-slate-800 text-xs">
                    <p className="font-medium text-white">{user.full_name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>

                  <div className="py-1">
                    <p className="px-3 py-1 text-[10px] uppercase tracking-wider font-bold text-slate-500">
                      Switch Active Role (Demo)
                    </p>
                    {(['passenger', 'driver', 'coordinator', 'admin'] as UserRole[]).map((r) => {
                      const isPrivileged = r === 'coordinator' || r === 'admin';
                      return (
                        <button
                          key={r}
                          onClick={() => handleRoleSelect(r)}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                            role === r
                              ? 'bg-cyan-500/15 text-cyan-300 font-semibold'
                              : 'text-slate-300 hover:bg-[#162544] hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="capitalize">{roleLabels[r]}</span>
                            {isPrivileged && role !== r && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                                Login Req
                              </span>
                            )}
                          </div>
                          {role === r ? (
                            <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                          ) : isPrivileged ? (
                            <span className="text-slate-500 text-[10px]">🔒</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1 mt-1 border-t border-slate-800">
                    <button
                      onClick={() => {
                        logout();
                        setRoleDropdownOpen(false);
                        onNavigate('landing');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => openLoginModal()}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                onClick={openRegisterModal}
                className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 rounded-lg shadow-md shadow-blue-500/20 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Car, ArrowRight, X, Wallet } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar } from './components/common/Navbar.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ExploreRidesPage } from './pages/ExploreRidesPage.tsx';
import { PassengerDashboard } from './pages/dashboards/PassengerDashboard.tsx';
import { DriverDashboard } from './pages/dashboards/DriverDashboard.tsx';
import { CoordinatorDashboard } from './pages/dashboards/CoordinatorDashboard.tsx';
import { AdminDashboard } from './pages/dashboards/AdminDashboard.tsx';
import { SqlWorkbenchModal } from './pages/dbms/SqlWorkbenchModal.tsx';
import { LoginModal } from './components/auth/LoginModal.tsx';
import { RegisterModal } from './components/auth/RegisterModal.tsx';
import { PublishRideModal } from './components/rides/PublishRideModal.tsx';
import { BengaluruMap } from './components/map/BengaluruMap.tsx';

function MainApp() {
  const {
    role,
    user,
    isStandardCommuter,
    activeMode,
    setActiveMode,
    showActivityPicker,
    setShowActivityPicker,
    openLoginModal,
  } = useAuth();
  const [currentView, setCurrentView] = useState<'landing' | 'explore' | 'corridors' | 'dashboard'>('landing');
  const [exploreParams, setExploreParams] = useState<{ origin?: string; destination?: string; seats?: number }>({});
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);

  const handleNavigate = (view: string, params?: any) => {
    if (view === 'explore' && params) {
      setExploreParams(params);
    }
    setCurrentView(view as any);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderDashboard = () => {
    if (!user || !role) {
      return (
        <div className="max-w-lg mx-auto my-12 p-8 rounded-3xl bg-[#0D1628] border border-slate-800 text-center space-y-4">
          <h2 className="text-2xl font-extrabold text-white">Sign In or Create Your Account</h2>
          <p className="text-xs text-slate-400">
            Use one commuter account to both Find a Ride (Passenger) and Offer a Ride (Driver), or sign in as Coordinator / Admin.
          </p>
          <button
            onClick={() => openLoginModal()}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-xs cursor-pointer"
          >
            Sign In / Create Account
          </button>
        </div>
      );
    }

    if (role === 'coordinator') {
      return <CoordinatorDashboard onNavigateHome={() => handleNavigate('landing')} />;
    }
    if (role === 'admin') {
      return <AdminDashboard onNavigateHome={() => handleNavigate('landing')} />;
    }

    // Unified commuter account switches seamlessly between Passenger and Driver modes using the exact same user_id
    return activeMode === 'driver' ? (
      <DriverDashboard />
    ) : (
      <PassengerDashboard onFindRide={() => handleNavigate('explore')} />
    );
  };

  return (
    <div className="min-h-screen bg-[#080E1C] text-[#F8FAFC] flex flex-col font-sans">
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            onNavigate={handleNavigate}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
          />
        )}

        {currentView === 'explore' && (
          <ExploreRidesPage
            initialOrigin={exploreParams.origin}
            initialDestination={exploreParams.destination}
            initialSeats={exploreParams.seats}
          />
        )}

        {currentView === 'corridors' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                Bengaluru Transit Grid
              </span>
              <h1 className="text-3xl font-extrabold text-white mt-1">
                Bengaluru Tech Corridor Arteries
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Geographic coordinates and live corridor delay telemetry for major employment zones.
              </p>
            </div>
            <BengaluruMap
              onSelectCorridor={(from, to) => handleNavigate('explore', { origin: from, destination: to })}
            />
          </div>
        )}

        {currentView === 'dashboard' && (
          <div className="max-w-7xl mx-auto px-6 py-10">
            {renderDashboard()}
          </div>
        )}
      </main>

      {/* Post-Login Activity Chooser for Unified Standard Users */}
      {showActivityPicker && isStandardCommuter && user && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0B1428] border border-cyan-500/40 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl relative space-y-5 text-slate-200">
            <button
              onClick={() => setShowActivityPicker(false)}
              aria-label="Close activity selector"
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono mb-1">
                <span className="text-cyan-400 font-bold uppercase tracking-wider">
                  Welcome, {user.full_name}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#111D35] border border-slate-700 text-slate-300">
                  User ID #{user.user_id}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 inline-flex items-center gap-1">
                  <Wallet className="w-3 h-3" /> Wallet: ₹{(user.wallet_balance ?? 0).toFixed(2)}
                </span>
              </div>
              <h3 className="text-2xl font-extrabold text-white">
                What would you like to do today?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Your single CarpoolX account (ID #{user.user_id}) supports both passenger and driver trips. Switch modes anytime from the top bar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('passenger');
                  setShowActivityPicker(false);
                  handleNavigate('dashboard');
                }}
                className="p-5 rounded-2xl bg-[#111D35] hover:bg-[#132548] border border-cyan-500/40 text-left transition-all cursor-pointer space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white flex items-center justify-between">
                    <span>Find a Ride (Passenger)</span>
                    <ArrowRight className="w-4 h-4 text-cyan-400" />
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Search Bengaluru carpools, reserve seats without upfront charges, edit pending destinations, and pay via CarpoolX Wallet after ride completion.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMode('driver');
                  setShowActivityPicker(false);
                  handleNavigate('dashboard');
                }}
                className="p-5 rounded-2xl bg-[#111D35] hover:bg-[#10293d] border border-emerald-500/40 text-left transition-all cursor-pointer space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white flex items-center justify-between">
                    <span>Offer a Ride (Driver)</span>
                    <ArrowRight className="w-4 h-4 text-emerald-400" />
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Publish rides, accept/reject or complete individual passenger bookings, and view credited earnings.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Modals */}
      <LoginModal />
      <RegisterModal />
      <SqlWorkbenchModal />

      {isPublishModalOpen && (
        <PublishRideModal
          onClose={() => setIsPublishModalOpen(false)}
          onSuccess={() => {
            handleNavigate('explore');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}


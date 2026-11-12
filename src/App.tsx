/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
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
import { Footer } from './components/common/Footer.tsx';

function MainApp() {
  const { role, user } = useAuth();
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
    switch (role) {
      case 'driver':
        return <DriverDashboard />;
      case 'coordinator':
        return <CoordinatorDashboard onNavigateHome={() => handleNavigate('landing')} />;
      case 'admin':
        return <AdminDashboard onNavigateHome={() => handleNavigate('landing')} />;
      case 'passenger':
      default:
        return <PassengerDashboard onFindRide={() => handleNavigate('explore')} />;
    }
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

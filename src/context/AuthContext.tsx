import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, PassengerProfile, DriverProfile, Vehicle, WalletLedgerEntry } from '../types';
import { api, setApiAuthToken } from '../services/api.ts';

export type CommuterMode = 'passenger' | 'driver';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isStandardCommuter: boolean;
  hasDriverProfile: boolean;
  activeMode: CommuterMode;
  setActiveMode: (mode: CommuterMode) => void;
  showActivityPicker: boolean;
  setShowActivityPicker: (open: boolean) => void;
  passengerProfile: PassengerProfile | null;
  driverProfile: DriverProfile | null;
  vehicle: Vehicle | null;
  walletLedger: WalletLedgerEntry[];
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthChecking: boolean;
  canAccessDbmsStudio: boolean;
  login: (email: string, pass: string, expectedRole?: UserRole) => Promise<User>;
  register: (payload: any) => Promise<User>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  openLoginModal: (targetRole?: UserRole, initialMode?: 'login' | 'register') => void;
  closeLoginModal: () => void;
  isLoginModalOpen: boolean;
  authModalStep: 'role_select' | 'auth';
  setAuthModalStep: (step: 'role_select' | 'auth') => void;
  selectedAuthRole: UserRole | null;
  setSelectedAuthRole: (role: UserRole | null) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
  privilegedRoleTarget: 'coordinator' | 'admin' | null;
  openRegisterModal: (targetRole?: 'user' | 'passenger' | 'driver') => void;
  closeRegisterModal: () => void;
  isRegisterModalOpen: boolean;
  openSqlWorkbench: () => void;
  closeSqlWorkbench: () => void;
  isSqlWorkbenchOpen: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MODE_STORAGE_KEY = 'carpoolx_active_mode';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [passengerProfile, setPassengerProfile] = useState<PassengerProfile | null>(null);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [walletLedger, setWalletLedger] = useState<WalletLedgerEntry[]>([]);
  const [activeMode, setActiveModeState] = useState<CommuterMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === 'driver' || saved === 'passenger') return saved;
    }
    return 'passenger';
  });
  const [showActivityPicker, setShowActivityPicker] = useState(false);

  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem('carpoolx_token') : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [authModalStep, setAuthModalStep] = useState<'role_select' | 'auth'>('role_select');
  const [selectedAuthRole, setSelectedAuthRole] = useState<UserRole | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isSqlWorkbenchOpen, setIsSqlWorkbenchOpen] = useState(false);

  const isStandardCommuter = Boolean(
    user && (user.role === 'user' || user.role === 'passenger' || user.role === 'driver')
  );
  const hasDriverProfile = Boolean(driverProfile && vehicle);
  const canAccessDbmsStudio = Boolean(user && user.role === 'admin');

  const setActiveMode = (mode: CommuterMode) => {
    setActiveModeState(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  };

  const applySession = (data: {
    user: User | null;
    passengerProfile?: PassengerProfile | null;
    driverProfile?: DriverProfile | null;
    vehicle?: Vehicle | null;
    walletLedger?: WalletLedgerEntry[];
    token?: string | null;
  }) => {
    setUser(data.user);
    setPassengerProfile(data.passengerProfile || null);
    setDriverProfile(data.driverProfile || null);
    setVehicle(data.vehicle || null);
    setWalletLedger(data.walletLedger || []);
    if (data.token !== undefined) {
      setApiAuthToken(data.token);
      setToken(data.token);
    }
  };

  const refreshMe = async () => {
    if (!token) {
      setIsAuthChecking(false);
      return;
    }
    try {
      const data = await api.getMe();
      if (data?.user) {
        applySession({
          user: data.user,
          passengerProfile: data.passengerProfile,
          driverProfile: data.driverProfile,
          vehicle: data.vehicle,
          walletLedger: data.walletLedger || [],
        });
      } else {
        applySession({ user: null, token: null });
      }
    } catch {
      applySession({ user: null, token: null });
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    setApiAuthToken(token);
  }, [token]);

  useEffect(() => {
    if (!canAccessDbmsStudio && isSqlWorkbenchOpen) {
      setIsSqlWorkbenchOpen(false);
    }
  }, [canAccessDbmsStudio, isSqlWorkbenchOpen]);

  useEffect(() => {
    refreshMe();
  }, []);

  // Prompt unauthenticated visitors first with identity gateway
  useEffect(() => {
    if (!isAuthChecking && !user) {
      const seen =
        typeof window !== 'undefined' ? window.sessionStorage.getItem('carpoolx_role_prompt_seen') : null;
      if (!seen) {
        setAuthModalStep('role_select');
        setSelectedAuthRole(null);
        setAuthModalMode('login');
        setIsLoginModalOpen(true);
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem('carpoolx_role_prompt_seen', '1');
        }
      }
    }
  }, [isAuthChecking, user]);

  const login = async (email: string, pass: string, expectedRole?: UserRole): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.login(email, pass, expectedRole);
      applySession({
        user: res.user,
        passengerProfile: res.passengerProfile,
        driverProfile: res.driverProfile,
        vehicle: res.vehicle,
        walletLedger: res.walletLedger || [],
        token: res.token,
      });
      setIsLoginModalOpen(false);
      setSelectedAuthRole(null);
      if (res.user?.role !== 'coordinator' && res.user?.role !== 'admin') {
        setIsSqlWorkbenchOpen(false);
        setShowActivityPicker(true);
      } else {
        setShowActivityPicker(false);
      }
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: any): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.register(payload);
      applySession({
        user: res.user,
        passengerProfile: res.passengerProfile,
        driverProfile: res.driverProfile,
        vehicle: res.vehicle,
        walletLedger: res.walletLedger || [],
        token: res.token,
      });
      setIsLoginModalOpen(false);
      setSelectedAuthRole(null);
      setShowActivityPicker(true);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    applySession({
      user: null,
      passengerProfile: null,
      driverProfile: null,
      vehicle: null,
      walletLedger: [],
      token: null,
    });
    setSelectedAuthRole(null);
    setShowActivityPicker(false);
    setIsSqlWorkbenchOpen(false);
  };

  const handleOpenLoginModal = (targetRole?: UserRole, initialMode: 'login' | 'register' = 'login') => {
    if (targetRole) {
      const normalized = targetRole === 'passenger' || targetRole === 'driver' ? 'user' : targetRole;
      setSelectedAuthRole(normalized);
      setAuthModalStep('auth');
      setAuthModalMode(
        normalized === 'coordinator' || normalized === 'admin' ? 'login' : initialMode
      );
    } else {
      setSelectedAuthRole(null);
      setAuthModalStep('role_select');
      setAuthModalMode(initialMode);
    }
    setIsLoginModalOpen(true);
  };

  const handleCloseLoginModal = () => {
    setIsLoginModalOpen(false);
    setSelectedAuthRole(null);
  };

  const handleOpenRegisterModal = (_targetRole?: 'user' | 'passenger' | 'driver') => {
    setSelectedAuthRole('user');
    setAuthModalStep('auth');
    setAuthModalMode('register');
    setIsLoginModalOpen(true);
  };

  const handleOpenSqlWorkbench = () => {
    if (!canAccessDbmsStudio) return;
    setIsSqlWorkbenchOpen(true);
  };

  const privilegedRoleTarget: 'coordinator' | 'admin' | null =
    selectedAuthRole === 'coordinator' || selectedAuthRole === 'admin' ? selectedAuthRole : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isStandardCommuter,
        hasDriverProfile,
        activeMode,
        setActiveMode,
        showActivityPicker,
        setShowActivityPicker,
        passengerProfile,
        driverProfile,
        vehicle,
        walletLedger,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        isAuthChecking,
        canAccessDbmsStudio,
        login,
        register,
        logout,
        refreshMe,
        openLoginModal: handleOpenLoginModal,
        closeLoginModal: handleCloseLoginModal,
        isLoginModalOpen,
        authModalStep,
        setAuthModalStep,
        selectedAuthRole,
        setSelectedAuthRole,
        authModalMode,
        setAuthModalMode,
        privilegedRoleTarget,
        openRegisterModal: handleOpenRegisterModal,
        closeRegisterModal: handleCloseLoginModal,
        isRegisterModalOpen: false,
        openSqlWorkbench: handleOpenSqlWorkbench,
        closeSqlWorkbench: () => setIsSqlWorkbenchOpen(false),
        isSqlWorkbenchOpen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


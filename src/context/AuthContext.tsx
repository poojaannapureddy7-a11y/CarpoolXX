import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api, setApiAuthToken } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  canAccessDbmsStudio: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  switchRole: (newRole: UserRole) => Promise<void>;
  openLoginModal: (targetRole?: 'coordinator' | 'admin') => void;
  closeLoginModal: () => void;
  isLoginModalOpen: boolean;
  privilegedRoleTarget: 'coordinator' | 'admin' | null;
  openRegisterModal: () => void;
  closeRegisterModal: () => void;
  isRegisterModalOpen: boolean;
  openSqlWorkbench: () => void;
  closeSqlWorkbench: () => void;
  isSqlWorkbenchOpen: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to Passenger (Karthik Rao) for immediate rich exploration
  const [user, setUser] = useState<User | null>({
    user_id: 8,
    full_name: 'Karthik Rao',
    email: 'karthik.rao@infosys.com',
    phone: '+91 97410 88008',
    role: 'passenger',
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    is_active: true,
    rating: 4.9,
    total_rides_count: 42,
    created_at: '2026-02-15T08:10:00Z',
  });
  const [token, setToken] = useState<string | null>('carpoolx_token_8_demo');
  const [isLoading, setIsLoading] = useState(false);

  // Modals state
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [privilegedRoleTarget, setPrivilegedRoleTarget] = useState<'coordinator' | 'admin' | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isSqlWorkbenchOpen, setIsSqlWorkbenchOpen] = useState(false);

  const canAccessDbmsStudio = Boolean(user && (user.role === 'coordinator' || user.role === 'admin'));

  useEffect(() => {
    setApiAuthToken(token);
  }, [token]);

  useEffect(() => {
    if (!canAccessDbmsStudio && isSqlWorkbenchOpen) {
      setIsSqlWorkbenchOpen(false);
    }
  }, [canAccessDbmsStudio, isSqlWorkbenchOpen]);

  useEffect(() => {
    // Attempt to verify session
    api.getMe()
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await api.login(email, pass);
      setApiAuthToken(res.token);
      setUser(res.user);
      setToken(res.token);
      setIsLoginModalOpen(false);
      setPrivilegedRoleTarget(null);
      if (res.user?.role !== 'coordinator' && res.user?.role !== 'admin') {
        setIsSqlWorkbenchOpen(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setApiAuthToken(null);
    setUser(null);
    setToken(null);
    setPrivilegedRoleTarget(null);
    setIsSqlWorkbenchOpen(false);
  };

  const switchRole = async (newRole: UserRole) => {
    setIsLoading(true);
    try {
      const res = await api.switchRole(newRole);
      if (res.user) {
        setApiAuthToken(res.token);
        setUser(res.user);
        setToken(res.token);
        if (res.user.role !== 'coordinator' && res.user.role !== 'admin') {
          setIsSqlWorkbenchOpen(false);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenLoginModal = (targetRole?: 'coordinator' | 'admin') => {
    setPrivilegedRoleTarget(targetRole || null);
    setIsLoginModalOpen(true);
  };

  const handleCloseLoginModal = () => {
    setIsLoginModalOpen(false);
    setPrivilegedRoleTarget(null);
  };

  const handleOpenSqlWorkbench = () => {
    if (!canAccessDbmsStudio) return;
    setIsSqlWorkbenchOpen(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'passenger',
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        canAccessDbmsStudio,
        login,
        logout,
        switchRole,
        openLoginModal: handleOpenLoginModal,
        closeLoginModal: handleCloseLoginModal,
        isLoginModalOpen,
        privilegedRoleTarget,
        openRegisterModal: () => setIsRegisterModalOpen(true),
        closeRegisterModal: () => setIsRegisterModalOpen(false),
        isRegisterModalOpen,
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

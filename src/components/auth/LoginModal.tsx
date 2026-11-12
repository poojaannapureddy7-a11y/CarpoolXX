import React, { useState } from 'react';
import { X, Lock, Mail, AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export const LoginModal: React.FC = () => {
  const { isLoginModalOpen, closeLoginModal, login, openRegisterModal, privilegedRoleTarget } = useAuth();
  
  const isPrivileged = Boolean(privilegedRoleTarget);
  const initialEmail =
    privilegedRoleTarget === 'admin'
      ? 'admin@carpoolx.in'
      : privilegedRoleTarget === 'coordinator'
      ? 'priya.nair@carpoolx.in'
      : 'karthik.rao@infosys.com';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('Password@123');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (privilegedRoleTarget === 'admin') {
      setEmail('admin@carpoolx.in');
    } else if (privilegedRoleTarget === 'coordinator') {
      setEmail('priya.nair@carpoolx.in');
    } else {
      setEmail('karthik.rao@infosys.com');
    }
  }, [privilegedRoleTarget]);

  if (!isLoginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password@123');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className={`border rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl relative text-slate-200 transition-all ${
        isPrivileged
          ? 'bg-[#0B1428] border-cyan-500/50 shadow-cyan-950/60 ring-1 ring-cyan-500/30'
          : 'bg-[#0D1628] border-slate-700 shadow-2xl'
      }`}>
        <button
          onClick={closeLoginModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">
                {isPrivileged ? 'Security Access Verification' : 'Identity & Access Management'}
              </span>
              {isPrivileged && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-bold uppercase">
                  {privilegedRoleTarget}
                </span>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              {isPrivileged
                ? `${privilegedRoleTarget === 'admin' ? 'Administrator' : 'Coordinator'} Sign In Required`
                : 'Sign In to CarpoolX'}
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              {isPrivileged
                ? `Privileged credentials required to manage ${
                    privilegedRoleTarget === 'admin'
                      ? 'platform database, concurrency, and audit logs'
                      : 'corporate commute pools, corridor clusters, and driver verification'
                  }.`
                : 'Access your personalized commute dashboard with role-based permissions.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#111D35] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>
          </div>

          {/* Quick Demo Fill Buttons */}
          <div className="pt-2 border-t border-slate-800">
            <p className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider mb-2">
              Instant Demo Credentials (Academic Testing)
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickDemo('karthik.rao@infosys.com')}
                className="px-2.5 py-1.5 rounded-lg bg-[#111D35] border border-slate-800 hover:border-cyan-500/50 text-slate-300 text-left cursor-pointer"
              >
                <span className="font-semibold text-white block">Passenger</span>
                <span className="text-[10px] text-slate-400 truncate block">karthik.rao@infosys</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('rajesh.driver@gmail.com')}
                className="px-2.5 py-1.5 rounded-lg bg-[#111D35] border border-slate-800 hover:border-cyan-500/50 text-slate-300 text-left cursor-pointer"
              >
                <span className="font-semibold text-white block">Driver</span>
                <span className="text-[10px] text-slate-400 truncate block">rajesh.driver@gmail</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('priya.nair@carpoolx.in')}
                className="px-2.5 py-1.5 rounded-lg bg-[#111D35] border border-slate-800 hover:border-cyan-500/50 text-slate-300 text-left cursor-pointer"
              >
                <span className="font-semibold text-white block">Coordinator</span>
                <span className="text-[10px] text-slate-400 truncate block">priya.nair@carpoolx</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin@carpoolx.in')}
                className="px-2.5 py-1.5 rounded-lg bg-[#111D35] border border-slate-800 hover:border-cyan-500/50 text-slate-300 text-left cursor-pointer"
              >
                <span className="font-semibold text-white block">Administrator</span>
                <span className="text-[10px] text-slate-400 truncate block">admin@carpoolx.in</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-4"
          >
            {isSubmitting ? 'Authenticating...' : 'Sign In'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <p className="text-center text-xs text-slate-400 pt-2">
            New to CarpoolX?{' '}
            <button
              type="button"
              onClick={() => {
                closeLoginModal();
                openRegisterModal();
              }}
              className="text-cyan-400 hover:underline font-semibold cursor-pointer"
            >
              Create Account
            </button>
          </p>
        </form>
      </div>
    </div>
  );
};

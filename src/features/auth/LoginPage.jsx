import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import logo from '../../assets/branding/watar-logo-primary.png';
import { useLogin } from './hooks/useLogin';
import ForgotPasswordModal from './components/ForgotPasswordModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const {
    formData,
    error,
    loading,
    imageError,
    setImageError,
    showReset,
    resetStep,
    setResetStep,
    resetData,
    resetCooldown,
    resetMaskedChatId,
    resetError,
    setResetError,
    resetLoading,
    handleLoginChange,
    handleResetChange,
    openReset,
    closeReset,
    handleLoginSubmit,
    handleSendRecoveryOtp,
    handleResetSubmit,
  } = useLogin({ login, navigate });

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161717] border border-[#2a2c2c] rounded-2xl shadow-2xl p-8 space-y-6">
        {/* Logo & Title */}
        <div className="text-center">
          {!imageError ? (
            <img
              src={logo}
              alt="Gym Pro Logo"
              onError={() => setImageError(true)}
              className="w-20 h-20 mx-auto mb-4 object-contain"
            />
          ) : (
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 flex items-center justify-center font-black text-2xl text-[#CCFF00]">
              AG
            </div>
          )}
          <h1 className="text-2xl font-black font-display text-white uppercase tracking-wider">Gym Pro</h1>
          <p className="text-slate-400 mt-1 text-xs font-bold uppercase tracking-widest">Management System</p>
        </div>

        {error && (
          <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] p-3 rounded-xl text-xs font-bold uppercase tracking-wider text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-slate-500" />
              </div>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleLoginChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                placeholder="username"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Password</label>
              <button
                type="button"
                onClick={openReset}
                className="text-[10px] font-bold uppercase tracking-widest text-[#8B5CF6] hover:text-[#7c3aed] transition-colors"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-slate-500" />
              </div>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleLoginChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#CCFF00] hover:bg-[#b8e600] active:scale-95 text-black font-black uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 mt-2"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>

      <ForgotPasswordModal
        showReset={showReset}
        resetStep={resetStep}
        setResetStep={setResetStep}
        resetData={resetData}
        resetCooldown={resetCooldown}
        resetMaskedChatId={resetMaskedChatId}
        resetError={resetError}
        setResetError={setResetError}
        resetLoading={resetLoading}
        handleResetChange={handleResetChange}
        closeReset={closeReset}
        handleSendRecoveryOtp={handleSendRecoveryOtp}
        handleResetSubmit={handleResetSubmit}
      />
    </div>
  );
}

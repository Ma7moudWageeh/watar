import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import logo from '../../assets/branding/watar-logo-primary.png';
import watarMonogram from '../../assets/branding/watar-monogram.png';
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
      <div className="w-full max-w-md bg-[#161717] border border-[#2A2C2C] rounded-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          {!imageError ? (
            <img
              src={logo}
              alt="WATAR"
              onError={() => setImageError(true)}
              className="h-12 w-auto mx-auto object-contain"
            />
          ) : (
            <img
              src={watarMonogram}
              alt="WATAR"
              className="w-14 h-14 mx-auto object-contain"
            />
          )}
          <p className="text-[#868989] text-xs font-semibold uppercase tracking-widest">
            Gym Management System
          </p>
        </div>

        {error && (
          <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/40 text-[#F43F5E] p-3 rounded-xl text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleLoginChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                placeholder="username"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">
                Password
              </label>
              <button
                type="button"
                onClick={openReset}
                className="text-[11px] font-semibold text-[#B4B8B8] hover:text-[#CCFF00] transition-colors"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleLoginChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                placeholder="Enter password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 mt-2"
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
